<div align="center">

# Stremio Intelligent Debrid Search Addon

<p>
  <img alt="GitHub Release" src="https://img.shields.io/github/v/release/nepiraw/Stremio-IntellDebridSearch">
  <img src="https://img.shields.io/badge/Stremio-Addon-purple" alt="Stremio" />
  <img src="https://img.shields.io/badge/Node.js-24+-brightgreen" alt="Node.js" />
</p>

</div>

---

<p align="center"><i><b>Stremio addon to search downloads and torrents in your Debrid cloud.<br></b>
<small><i>Forked and improved from original <a href="https://github.com/MrMonkey42/stremio-addon-debrid-search">DebridSearch</a> addon</i></small></p>


---
## ⚡ Public install

Addon currently available at: 
- **https://intell-debridsearch.nepiraw.com** (preferred)
- **https://intell-debridsearch.vercel.app** (backup)



## Features

- **Search your whole Debrid cloud**: not only torrents. Saved links, web downloads, usenet downloads and cloud files are searched too, wherever your provider offers them
- **Advanced parsing**: 
  - Handles alternate titles, 
  - Absolute episode numbers (for anime)
  - Better season parsing (catalogs may display anime as S01, instead of accurate season number)
  - Quality detection
- **Intelligent episode/title matching**: Uses TheTVDB and TMDb APIs for improved accuracy
- **Optional poster + metadata enrichment**: Reuses TMDb/Cinemeta poster and metadata
- **Multi-provider support**: AllDebrid, RealDebrid, Premiumize, Torbox, Debrid-Link
- **Tells you when your API key is the problem**: a rejected, expired or blocked key shows a message in the client with the action to take
- **Content-agnostic**: Works for movies, series, anime, and more

**What gets searched, per provider**

| Provider | Searched |
|---|---|
| **AllDebrid** | magnets + saved links |
| **RealDebrid** | torrents + web downloads |
| **Torbox** | torrents + web downloads + usenet downloads |
| **Debrid-Link** | seedbox + downloader links |
| **Premiumize** | your whole cloud drive |

Only content that is ready to play is listed. A file still downloading, expired, or no longer held by the provider is left out.

**Examples**
- Classic serie : <p>
  [![2025-08-10-22h17-10.png](https://i.postimg.cc/9fn7Fd5B/2025-08-10-22h17-10.png)](https://postimg.cc/2qn60B5q)
- Anime with catalog showing as S01<p>
[![2025-08-10-22h19-33.png](https://i.postimg.cc/6p62rjB0/2025-08-10-22h19-33.png)](https://postimg.cc/fJFRZvtt)

## 📋 Table of Contents
  - [⚙️ Configuration](#️-configuration)
    - [Access Configuration](#access-configuration)
    - [Configuration Options](#configuration-options)
    - [Recommendations](#recommendations)
  - [🚀 Self-Hosting Installation](#-self-hosting-installation)
    - [🐳 Docker Compose (Recommended)](#-docker-compose-recommended)
    - [🐍 Manual Installation](#-manual-installation)
    - [🔺 Vercel Deployment](#-vercel-deployment)
  - [🔧 Environment Variables](#-environment-variables)
  - [❓ FAQs](#-faqs)
  - [📚 Documentation](#-documentation)

## ⚙️ Configuration

### Access Configuration
1. Navigate to your addon URL (e.g., http://localhost:3001 or your domain)
2. Configure your Debrid provider and API keys
3. Click "Install Addon" to add it to Stremio

### Configuration Options
- **Provider Selection**: Choose your Debrid provider<p>
    - [x] AllDebrid, 
    - [x] RealDebrid,
    - [x] Torbox,
    - [x] Debrid-Link,
    - [x] Premiumize

- **API Keys**: Enter your debrid provider API key.

### Recommendations
- Order your addons so that the Intelligent Debrid Search addon is all the way at the top. This way:
  - If you have matching content in your debrid cloud, it will be found instantly.
  - If nothing matches, nothing will appear and you can use your favorites addons as usual, but next time, the newly added content will appear first.
- Provide feedback on unrecognized titles or false positives to help improve the addon.

## 🚀 Self-Hosting Installation

> **Runtime target:** use **Node 24 LTS** for local self-hosting, CI, and container builds.

### 🐳 Docker Compose (Recommended)

The easiest way to run the addon is using Docker Compose with image from Docker Hub.

1. **Create a `docker-compose.yml` file:**

```yaml
services:
  stremio-intelldebridsearch:
    image: nepiraw/stremio-intelldebridsearch:latest
    container_name: stremio-intelldebridsearch
    restart: unless-stopped
    ports:
      - "3001:3001"
    environment:
      # Set your public addon URL
      - ADDON_URL=https://your-domain.com
      - TMDB_API_KEY=
      - TVDB_API_KEY=
      - LOG_LEVEL=info
      - ENABLE_CATALOG_POSTERS=true
      - CATALOG_ENRICHMENT_CACHE_ENABLED=true
      - CATALOG_ENRICHMENT_CACHE_DB_PATH=./data/catalog-enrichment-cache.sqlite
      - VARIANT_SYSTEM_ENABLED=true
      - ENABLE_RELEASE_GROUP=true
      - ENABLE_MULTI_STREAM_PER_TORRENT=false
```

2. **Start the container:**

```bash
docker-compose up -d
```

#### AllDebrid Users: Unlock Relay

AllDebrid refuses `link/unlock` from server addresses (`NO_SERVER` error) from known datacenters, so a self-hosted addon cannot start playback without a relay. Set `ALLDEBRID_RELAY_URL` to choose where that one call leaves from. Every other AllDebrid call stays direct.

| `ALLDEBRID_RELAY_URL` value | Relay type | Example use |
|---|---|---|
| `https://...` | HTTP relay: the addon sends the unlock to `<URL>/v4/link/unlock` | A reverse proxy you host elsewhere that forwards the call to AllDebrid |
| `socks5h://host:port` | SOCKS proxy: the addon sends the unlock to AllDebrid through the proxy | An SSH tunnel to a machine on a home connection |

```yaml
services:
  stremio-intelldebridsearch:
    environment:
      - ALLDEBRID_RELAY_URL=https://<your-relay-host>
      - ALLDEBRID_RELAY_TOKEN=${ALLDEBRID_RELAY_TOKEN}
```

`ALLDEBRID_RELAY_TOKEN` is sent to an HTTP relay as the `x-relay-token` header, so only your addon can use it. It is never sent to AllDebrid.

#### AllDebrid Users: WARP Proxy (Legacy)

> **⚠️ AllDebrid also refuses `link/unlock` from Cloudflare WARP addresses.** Enabling WARP no longer avoids `NO_SERVER`. Use `ALLDEBRID_RELAY_URL` above instead. WARP stays available in case AllDebrid changes its policy again; when both are set, `ALLDEBRID_RELAY_URL` wins.

The Docker image includes an embedded [Cloudflare WARP](https://one.one.one.one/) proxy that routes only `link/unlock` calls through WARP. To enable it, add these settings to your `docker-compose.yml`:

```yaml
services:
  stremio-intelldebridsearch:
    environment:
      - WARP_ENABLED=true
    volumes:
      - warp-data:/var/lib/cloudflare-warp

volumes:
  warp-data:
```

> **📝 Notes:**
> - WARP registration is automatic on first start. The `warp-data` volume persists registration across restarts.
> - Only `link/unlock` requests are proxied. Every other API call keeps your host's own address.
> - WARP runs in proxy mode

1. **Access your addon:**

Open `http://URL:PORT/configure` in your browser to configure the addon.

> **📝 Notes:**
> - Update to the latest version: `docker-compose pull && docker-compose up -d`
> - For environment file: Create `.env` and use `env_file: - .env` in docker-compose.yml instead of listing environment variables

### 🐍 Manual Installation

1. **Clone the repository:**
```bash
git clone https://github.com/NepiRaw/Stremio-IntellDebridSearch.git
cd Stremio-IntellDebridSearch
```
2. **Install dependencies (with Node 24 active):**
```bash
corepack enable
pnpm install
```
3. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your API keys
```
4. **Start the addon:**
```bash
pnpm start
```
5. **Access your addon at `http://localhost:3001` (or your configured domain)**

> **This project is pnpm only.** There is no npm lockfile, and the Docker image installs with `pnpm install --frozen-lockfile`.

> **If you see a `NODE_MODULE_VERSION` mismatch for `better-sqlite3`:** you started the addon with a different Node version than the one used to install/rebuild dependencies. Switch back to Node 24 and run `pnpm install` or `pnpm rebuild better-sqlite3`.


### 🔺 Vercel Deployment

1. **Copy this repository to your GitHub account**
2. **Deploy to Vercel:**
   - Connect your GitHub repository to Vercel
   - Configure environment variables in the Vercel dashboard (see below)
   - Vercel will auto-detect install and build commands

---

## 🔧 Environment Variables

| Variable                | Required | Default           | Description                                                                                   |
|-------------------------|----------|-------------------|-----------------------------------------------------------------------------------------------|
| `TVDB_API_KEY`          | ❌ Recommended       | (empty)           | TheTVDB API key for absolute episode matching (optional, get from thetvdb.com)                |
| `TMDB_API_KEY`          | ❌ Recommended      | (empty)           | TMDb API key for enhanced title matching (optional, get from themoviedb.org)                  |
| `ENABLE_CATALOG_POSTERS`| ❌       | false            | Enables catalog posters and clicked-item metadata enrichment for strong-confidence matches only |
| `CATALOG_ENRICHMENT_CACHE_ENABLED` | ❌ | true | Enables the persistent SQLite cache for accepted/rejected poster + metadata enrichment decisions |
| `CATALOG_ENRICHMENT_CACHE_DB_PATH` | ❌ | `./data/catalog-enrichment-cache.sqlite` | SQLite file used for persistent catalog enrichment cache |
| `CATALOG_ENRICHMENT_RESOLUTION_POSITIVE_TTL_DAYS` | ❌ | 14 | Positive TTL for accepted poster/content-resolution matches |
| `CATALOG_ENRICHMENT_RESOLUTION_NEGATIVE_TTL_HOURS` | ❌ | 12 | Negative TTL for rejected poster/content-resolution matches |
| `CATALOG_ENRICHMENT_METADATA_POSITIVE_TTL_HOURS` | ❌ | 48 | Positive TTL for cached metadata enrichment payloads |
| `CATALOG_ENRICHMENT_METADATA_NEGATIVE_TTL_HOURS` | ❌ | 6 | Negative TTL for metadata misses |
| `CATALOG_ENRICHMENT_METADATA_SUSPECT_TTL_HOURS` | ❌ | 12 | Shorter TTL for suspicious upstream metadata that should be refreshed sooner |
| `CATALOG_ENRICHMENT_CACHE_WAL_SIZE_LIMIT_MB` | ❌ | 32 | Caps the retained SQLite WAL file size after checkpoints to reduce disk churn |
| `CATALOG_ENRICHMENT_CACHE_MAX_DB_MB` | ❌ | 0 (disabled) | Soft limit for the main SQLite cache file; set to a positive value to prune older entries before the DB grows too large |
| `CATALOG_ENRICHMENT_CACHE_PRUNE_BATCH_SIZE` | ❌ | 100 | Number of cache entries pruned per maintenance batch when the soft DB limit is exceeded |
| `VARIANT_SYSTEM_ENABLED`| ❌       | true             | True/False - Enables detection of content variants (Directors Cut, Extended Edition, OVA, title variants, etc.)                 |
| `ENABLE_MULTI_STREAM_PER_TORRENT`| ❌       | false            | True/False - Controls stream processing mode. When false (default): single stream per torrent (ultra-fast). When true: multiple streams per torrent (comprehensive but slower) |
| `ENABLE_RELEASE_GROUP`  | ❌       | false            | True/False - Controls release group extraction and display. When true: shows release group info (e.g. "👥 [RARBG]"). When false (default): skips release group processing for better performance |
| `ADDON_URL`             | ❌       | http://127.0.0.1:3001 | Complete addon URL including port. Examples: `http://127.0.0.1:3002`, `https://my-addon.vercel.app` |
| `LOG_LEVEL`             | ❌       | info              | Logging level: error, warn, info, debug (optional)                                            |
| `CACHE_RECORDING_ENABLED` | ❌     | true              | Records which files a torrent holds, so a later search can skip re-reading them                |
| `CACHE_DB_PATH`         | ❌       | `./data/debrid-cache.sqlite` | SQLite file for the torrent/file record above                                |
| `CACHE_STALENESS_HOURS` | ❌       | 72                | How long a recorded torrent stays usable before it is read again                               |
| `CATALOG_ENRICHMENT_CACHE_CLEANUP_INTERVAL_SECONDS` | ❌ | 21600 | How often expired enrichment cache entries are swept (6 hours)                    |
| `ALLDEBRID_RELAY_URL`   | ❌ Recommended      | (empty)           | Where AllDebrid `link/unlock` leaves from: `https://...` HTTP relay or `socks5h://...` proxy (see AllDebrid Users above) |
| `ALLDEBRID_RELAY_TOKEN` | ❌ Recommended     | (empty)           | Sent as `x-relay-token` to an HTTP relay; ignored for SOCKS                                    |
| `WARP_ENABLED`          | ❌       | false             | Legacy: Cloudflare WARP proxy for AllDebrid `link/unlock` (Docker only). AllDebrid blocks WARP since 2026-11-02 |
| `WARP_LICENSE_KEY`      | ❌       | (empty)           | Optional WARP+ license key for upgraded bandwidth                                              |
| `WARP_PORT`             | ❌       | 40000             | Internal SOCKS5 proxy port used by WARP (no need to expose)                                    |
| `WARP_TIMEOUT`          | ❌       | 30                | Seconds to wait for the WARP daemon to reach each state before giving up                       |

**Catalog enrichment cache behavior:**
- The cache stores **final poster decisions** and **provider-agnostic metadata enrichment** (`background`, `logo`, synopsis tail, release info, IMDb rating, genres, runtime, links).
- Exact torrent/release filenames are stored as alias keys so the **same release name can hit cache across different users/providers**.
- A soft SQLite size guard can be enabled if you want it; when configured, it prunes the **oldest/least valuable entries first** instead of hard-failing writes.

**API Key Scenarios:**
- **TMDb API**: Improves search accuracy for international titles and alternate names
- **TheTVDB API**: Enables absolute episode number matching for content with non-standard numbering
- If you provide a TMDb API key, the addon will use international and alternate titles for better search accuracy.
- If you provide ALSO a TheTVDB API key, the addon will use absolute episode numbers for improved matching, especially for anime and non-standard series.
- If ONLY a TheTVDB API key or neither key is provided, the addon will still work, but without advanced matching, hence will be way less accurate for some content (especially anime, international titles, or series with unusual episode numbering).


---

## ❓ FAQs

**Q1. Why IntellDebridSearch is not showing any streaming links on the movie/series page?**
- The addon only shows streaming links for the downloads and torrents present in your Debrid account. It does NOT search Debrid services for content not already present in your Debrid account.
- The stream links on Stremio are based on Addon installation order. If IntellDebridSearch is at end of the installed addons, any streams shown by IntellDebridSearch would also be at the end of the streams list.
**Note:** I would recommend you to put IntellDebridSearch on top in the list to first get torrents from your debrid provider.

**Q2. How to add content to my debrid account for IntellDebridSearch to show them as streaming links?**
- You can find and manually add the torrent/link into your debrid account and if it matches the movie/series name, IntellDebridSearch will instantly try to find it and show it as a stream.
- It does not have to be a torrent. Depending on your provider, a saved link, a web download, a usenet download or a file sitting in your cloud drive is searched the same way (see the table in [Features](#features)).

**Q4. A file is in my debrid account and plays there, but no stream appears. Why?**
- Matching reads the **name of the item** your provider shows. If that name carries no title, for example a hash like `dc98870a45...`, the addon cannot tell what the item is and will not offer it for that movie or series.
- It still appears in the addon catalog, and playing it from there works

**Q3. Why am I not seeing the correct episode or movie?**
- The addon has many ways to find the correct movie or episode from your debrid provider, however, it may not always succeed due to variations in torrent naming, metadata, or content availability. Ensure that your Debrid account has the correct content added and a clear naming (title name, clear episode or season, ...).

---

## 📚 Documentation

- [Architecture document](docs/ARCHITECTURE.md) - Current architecture


---

<div align="center">
<b>Enjoy 😊</b>
</div>
