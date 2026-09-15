# Official Environmental Dataset Acquisition Guide
**Project:** SIH26001 — Phase 4.1: Authentic Environmental Data Foundation

This guide provides official instructions for acquiring authentic environmental datasets for the three Northeast India pilot locations:
1. **Guwahati** (`26.1445°N, 91.7362°E`, Kamrup Metro, Assam)
2. **Shillong** (`25.5788°N, 91.8933°E`, East Khasi Hills, Meghalaya)
3. **Tawang** (`27.5861°N, 91.8694°E`, Tawang District, Arunachal Pradesh)

---

## 1. MOSDAC GSMaP_ISRO Rain

- **Product Name:** GSMaP_ISRO Rain (Hourly Gauge-Corrected Rainfall)
- **Version:** Version 1.0 (beta)
- **Portal URL:** https://www.mosdac.gov.in/gsmap-isro-rain
- **Data Access Engine:** https://data.mosdac.gov.in or MOSDAC Data Download API (`mdapi`)
- **Native Format:** HDF5 (`.h5`)
- **Spatial Resolution:** 0.1° × 0.1° (~10 km grid), WGS84 (EPSG:4326)
- **Temporal Resolution:** Hourly (UTC)
- **Historical Testing Window:** `2024-09-20` to `2024-09-30`

### Manual Download Steps:
1. Register/Login at https://mosdac.gov.in/signup/
2. Download the official MOSDAC Data Download tool `mdapi.zip` from https://www.mosdac.gov.in/software/mdapi.zip
3. Configure `config.json` with your credentials:
   ```json
   {
     "user_credentials": {
       "username": "<YOUR_MOSDAC_USERNAME>",
       "password": "<YOUR_MOSDAC_PASSWORD>"
     },
     "search_parameters": {
       "datasetId": "GSMAP_ISRO_RAIN",
       "startTime": "2024-09-20",
       "endTime": "2024-09-30",
       "boundingBox": "90.0,24.0,94.0,29.0",
       "count": "240"
     },
     "download_settings": {
       "download_path": "data/raw/rainfall",
       "organize_by_date": false,
       "skip_user_prompt": true
     }
   }
   ```
4. Run `python mdapi.py`.
5. Expected files in `data/raw/rainfall/`:
   `GSMAP_ISRO_YYYYMMDD_HH00.h5`

---

## 2. MOSDAC Soil Wetness Index (SWI)

- **Product Name:** Soil Wetness Index (SWI) / Soil Moisture
- **Version:** Version 1.0 (beta)
- **Portal URL:** https://www.mosdac.gov.in/soil-moisture-0
- **Native Format:** GeoTIFF (`.tif`)
- **Spatial Resolution:** 40 km (resampled at 0.125 degrees), WGS84
- **Temporal Frequency:** 3-day composite
- **Official Extent Limitation (Row 19 of MetaData Table):**
  - `lat_min: 05N, lat_max: 24N, lon_min: 68E, lon_max: 90E`

### Critical Coverage Notice:
- **Guwahati** (`26.1445°N, 91.7362°E`), **Shillong** (`25.5788°N, 91.8933°E`), and **Tawang** (`27.5861°N, 91.8694°E`) lie **outside** this official geographic extent.
- The pipeline strictly flags these locations as **UNAVAILABLE** and returns `soil_wetness_index = null`.
- If acquiring data for other valid sub-regions:
  - Download from: https://www.mosdac.gov.in/opendata/soil_moisture/
  - Expected filename: `SWI_SMAP_I_YYYYMMD1_YYYYMMD2.tif`
  - Save to: `data/raw/soil_moisture/`

---

## 3. Bhuvan / NRSC CartoDEM (1 Arc-Second ~30m)

- **Product Name:** CartoDEM (Version 3 R1)
- **Derived From:** Cartosat-1 stereo imagery
- **Portal URL:** https://bhuvan.nrsc.gov.in/
- **Native Format:** GeoTIFF (`.tif`)
- **Resolution:** 1 arc-second (~30 m grid spacing), vertical accuracy ~8 m at 90% confidence
- **CRS:** Geographic WGS84 (EPSG:4326)

### Required CartoDEM 1° × 1° Tiles for Pilot Locations:
| Pilot Location | Coordinates | Required Tile Identifier | File Name |
|---|---|---|---|
| **Guwahati** | `26.1445°N, 91.7362°E` | `N26E091` | `CartoDEM_N26E091.tif` |
| **Shillong** | `25.5788°N, 91.8933°E` | `N25E091` | `CartoDEM_N25E091.tif` |
| **Tawang** | `27.5861°N, 91.8694°E` | `N27E091` | `CartoDEM_N27E091.tif` |

### Manual Download Steps:
1. Log in to https://bhuvan.nrsc.gov.in/data/download/
2. Navigate to: **Open Data Archive -> Elevation Data -> CartoDEM 1 Arc-Second**.
3. Select the 1° × 1° tiles for `N26E091`, `N25E091`, and `N27E091`.
4. Download the `.zip` / `.tif` archives.
5. Extract and place the GeoTIFF files into `data/raw/dem/`.

---

## 4. IMD Weather & Rainfall APIs

- **Official API Reference:** https://api.imd.gov.in/public/api_reference.html
- **Authentication:** Header `X-Api-Key: <IMD_API_KEY>` or query parameter `?api_key=<KEY>`
- **Relevant Pilot District IDs:**
  - Kamrup Metropolitan (Guwahati): District Code `298`
  - East Khasi Hills (Shillong): District Code `279`
  - Tawang: District Code `237`
- **Primary Endpoint:** `GET https://api.imd.gov.in/api/districtrainfall`
- Place cached raw JSON payloads into `data/raw/imd/`.
