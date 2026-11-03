/**
 * Provider Search Module
 * Handles bulk torrent fetching with provider-specific optimizations
 */

import Fuse from 'fuse.js';
import { logger } from '../utils/logger.js';

const search = logger.for('SEARCH');
import { listProviderLibrary } from '../providers/index.js';
import { extractKeywords } from './keyword-extractor.js';
import { isSameWork, tokenizeTitle } from './phase-1-title-matching.js';
import { parseName } from '../parsing/parser.js';

/**
 * Fetch all torrents from provider using optimized bulk methods
 * @param {string} providerName - Provider name
 * @param {string} apiKey - API key
 * @returns {Array} Array of normalized torrents
 */
export async function fetchProviderTorrents(providerName, apiKey) {
    const items = await listProviderLibrary(providerName, apiKey);
    if (!items) {
        throw new Error(`Unsupported provider: ${providerName}`);
    }

    logger.for('PROVIDER').at('list').debug('Library listed', { provider: providerName, items: items.length });
    return items;
}

/** Typo tolerance: 0.85 allows 15% of a keyword's characters to differ. */
const MIN_SIMILARITY = 0.85;

function normalizeRaw(text) {
    return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

function wordBoundaryPattern(keyword) {
    return new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
}

/**
 * Everything a keyword needs in order to be tested
 * Built once per request instead of once per (torrent, keyword) pair
 */
function prepareKeywords(keywords) {
    return keywords.map(keyword => {
        const extracted = extractKeywords(keyword).toLowerCase();

        return {
            rawPattern: wordBoundaryPattern(normalizeRaw(keyword)),
            extracted,
            extractedPattern: wordBoundaryPattern(extracted),
            maxDifferences: Math.floor(extracted.length * (1 - MIN_SIMILARITY))
        };
    });
}

/** Whether any window of the title differs from the keyword by no more than its tolerance. */
function fuzzyMatches(title, { extracted, extractedPattern, maxDifferences }) {
    if (extractedPattern.test(title)) {
        return true;
    }

    if (extracted.length < 4) {
        return false;
    }

    for (let i = 0; i <= title.length - extracted.length; i++) {
        let differences = 0;

        for (let j = 0; j < extracted.length; j++) {
            if (extracted[j] !== title[i + j]) {
                differences++;
                if (differences > maxDifferences) break;
            }
        }

        if (differences <= maxDifferences) {
            return true;
        }
    }

    return false;
}

function matchesAnyKeyword(torrentName, prepared) {
    const normalizedTitle = extractKeywords(torrentName).toLowerCase();
    const normalizedRaw = normalizeRaw(torrentName);

    return prepared.some(keyword =>
        keyword.rawPattern.test(normalizedRaw) || fuzzyMatches(normalizedTitle, keyword));
}

/**
 * Pre-filter torrents by keyword inclusion with optimized performance
 * @param {Array} allTorrents - Array of all torrents
 * @param {Array} keywords - Keywords to filter by
 * @param {Array<Set<string>>} aliasVocabularies - Alias vocabularies for the identity lane
 * @returns {Promise<Array>} Filtered torrents
 */
export async function preFilterTorrentsByKeywords(allTorrents, keywords, aliasVocabularies = []) {
    const startTime = Date.now();
    let rescued = 0;

    const prepared = prepareKeywords(keywords);
    const aliasWords = new Set(aliasVocabularies.flatMap(vocabulary => [...vocabulary]));

    const relevantTorrents = allTorrents.filter(torrent => {
        if (matchesAnyKeyword(torrent.name, prepared)) {
            return true;
        }

        if (!aliasWords.size || !tokenizeTitle(torrent.name).some(word => aliasWords.has(word))) {
            return false;
        }

        if (!isSameWork(parseName(torrent.name)?.title, aliasVocabularies)) {
            return false;
        }

        rescued++;
        return true;
    });

    const endTime = Date.now();
    search.at('prefilter').debug('Keywords matched', { input: allTorrents.length, keywordHits: relevantTorrents.length, identityMatches: rescued, duration: `${endTime - startTime}ms` });

    return relevantTorrents;
}

/**
 * The catalog's own search, used when no advanced search is configured: list the library, then
 * fuzzy match its names. Matching never belongs in a provider module, so it lives here.
 */
export async function searchProviderLibrary(providerName, apiKey, searchKey, threshold = 0.3) {
    const torrents = await fetchProviderTorrents(providerName, apiKey);
    if (!searchKey) return torrents;

    const fuse = new Fuse(torrents, { keys: ['name', 'filename'], threshold, minMatchCharLength: 2, includeScore: true });
    const found = fuse.search(searchKey).map(result => ({ ...result.item, searchScore: result.score }));

    search.at('title').debug('Titles matched', { mode: 'basic', input: torrents.length, titleMatches: found.length });
    return found;
}
