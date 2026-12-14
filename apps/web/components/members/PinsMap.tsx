'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import type { LayerGroup, Map as LeafletMap } from 'leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@bayou/supabase';
import type { Database } from '@bayou/supabase/types';
import { colors } from '@bayou/ui/tokens';
import { ACCEPTED_IMAGE_ACCEPT, prepareUploadFile } from '@/lib/uploads';
import { displayCrop, placePinImage } from '@/lib/pin-crop';
import { PinCropEditor } from '@/components/members/PinCropEditor';
import { PIN_SOURCE_MEMBER_EMBED, photoCreditLine, pinPhotoCredit, publicMemberName } from '@/lib/photo-credit';
import { removePinPhotoByUrl, removeUploadedPinPhoto, uploadPinPhoto, withSignedPinPhotos } from '@/lib/pin-photo';
import { PhotoShare } from '@/components/share/PhotoShare';
import { useCanCrop } from '@/lib/use-can-crop';

interface LeafletDivElement extends HTMLDivElement {
  _leaflet_id?: number;
}

type Pin = Database['public']['Tables']['pins']['Row'] & {
  source_submission_id?: string | null;
  source_member_id?: string | null;
  profiles: { display_name: string | null; avatar_url: string | null } | null;
  source_member?: { display_name: string | null } | null;
};

type Season = 'All' | 'Spring' | 'Summer' | 'Fall' | 'Winter';

interface PinsMapProps {
  userId: string;
  role: 'member' | 'guide' | 'admin';
}

declare global {
  interface Window {
    __deletePin?: (id: string, photoUrl: string | null) => Promise<void>;
    __editPinCrop?: (id: string) => void;
    __sharePin?: (id: string) => void;
  }
}

const BASE_LAYER_STORAGE_KEY = 'bayou-pins-base-layer';
const NAUTICAL_LAYER_NAME = 'NOAA nautical chart';

const SEASONS: Season[] = ['All', 'Spring', 'Summer', 'Fall', 'Winter'];

const SEASON_MONTHS: Record<Season, number[]> = {
  All: [],
  Spring: [3, 4, 5],
  Summer: [6, 7, 8],
  Fall: [9, 10, 11],
  Winter: [12, 1, 2],
};

export function PinsMap({ userId, role }: PinsMapProps) {
  const canCrop = useCanCrop();
  const mapRef = useRef<LeafletDivElement>(null);
  const pinsGroupRef = useRef<LayerGroup | null>(null);
  const pendingGroupRef = useRef<LayerGroup | null>(null);
  const [chartLayerActive, setChartLayerActive] = useState(false);
  const [pins, setPins] = useState<Pin[]>([]);
  const [season, setSeason] = useState<Season>('All');
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [mapCenter, setMapCenter] = useState({ lat: 29.5955, lng: -89.9067 });
  const [mapZoom, setMapZoom] = useState(11);
  const [showDropForm, setShowDropForm] = useState(false);
  const [newPin, setNewPin] = useState({
    caption: '',
    location_name: '',
    species: '',
    catch_date: new Date().toISOString().slice(0, 10),
  });
  const [mapInstance, setMapInstance] = useState<LeafletMap | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [clickedLatLng, setClickedLatLng] = useState<{ lat: number; lng: number } | null>(null);
  const [pinPhoto, setPinPhoto] = useState<File | null>(null);
  const [galleryPicks, setGalleryPicks] = useState<Array<{ id: string; label: string; displayName: string | null }>>([]);
  const [galleryPickId, setGalleryPickId] = useState('');
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [cropPinId, setCropPinId] = useState<string | null>(null);
  const [sharePinId, setSharePinId] = useState<string | null>(null);
  const pendingMarkerRef = useRef<unknown>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const supabase = useMemo(() => createClient(), []);
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - i);

  const loadPins = useCallback(async () => {
    let query = supabase
      .from('pins')
      .select(`*, profiles!pins_user_id_fkey(display_name, avatar_url), ${PIN_SOURCE_MEMBER_EMBED}`)
      .order('created_at', { ascending: false });

    if (season !== 'All') {
      const months = SEASON_MONTHS[season];
      // Filter by catch_date month within the selected year
      const monthFilters = months.map((m) => {
        const padded = String(m).padStart(2, '0');
        const start = `${year}-${padded}-01`;
        const endMonth = m === 12 ? 1 : m + 1;
        const endYear = m === 12 ? year + 1 : year;
        const end = `${endYear}-${String(endMonth).padStart(2, '0')}-01`;
        return `and(catch_date.gte.${start},catch_date.lt.${end})`;
      });
      query = query.or(monthFilters.join(','));
    } else {
      query = query.gte('catch_date', `${year}-01-01`).lt('catch_date', `${year + 1}-01-01`);
    }

    const { data } = await query;
    if (data) setPins(await withSignedPinPhotos(supabase, data as Pin[]));
  }, [season, year, supabase]);

  useEffect(() => {
    loadPins();
  }, [loadPins]);

  // Keep the page from scrolling while the pointer is over the map.
  // preventDefault alone: Leaflet's scroll-wheel zoom listens on this same
  // node, and stopPropagation would not be required for that. Do not stop
  // the event, or a listener registered later on this node could miss it.
  useEffect(() => {
    const container = mapRef.current;
    if (!container) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
    };
    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, []);

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapRef.current) return;
    let map: unknown;

    import('leaflet').then((L) => {
      // Leaflet CSS
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      // Fix default icon paths
      delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      if (!mapRef.current) return;
      if (mapRef.current._leaflet_id) return;

      const leafletMap = L.map(mapRef.current).setView([mapCenter.lat, mapCenter.lng], mapZoom);
      map = leafletMap;

      // Pins sit on their own pane, above every base layer.
      leafletMap.createPane('pins');
      const pinsPane = leafletMap.getPane('pins');
      if (pinsPane) pinsPane.style.zIndex = '650';

      const pinsGroup = L.layerGroup().addTo(leafletMap);
      const pendingGroup = L.layerGroup().addTo(leafletMap);
      pinsGroupRef.current = pinsGroup;
      pendingGroupRef.current = pendingGroup;

      const satellite = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: '&copy; Esri, USGS, NOAA',
          maxZoom: 19,
        }
      );
      const street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      });
      // NOAA MCS NOAAChartDisplay groups. Layer 0 is only "Information about
      // the chart display" (unsymbolized land and water). The chart itself is:
      // 1 features, 2 depths, 3 seabed, 4 traffic, 5 special areas,
      // 6 buoys/beacons/lights, 7 services.
      // Native tiles stop at 17; zoom 18 upscales those instead of requesting
      // a level the service does not draw.
      const nautical = L.tileLayer.wms(
        'https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/MaritimeChartService/WMSServer',
        {
          layers: '1,2,3,4,5,6,7',
          format: 'image/png',
          transparent: false,
          version: '1.1.1',
          attribution: 'NOAA Office of Coast Survey ENC &mdash; Not for navigation',
          maxZoom: 18,
          maxNativeZoom: 17,
          updateWhenIdle: true,
          keepBuffer: 2,
          tileSize: 512,
          zoomOffset: -1,
        }
      );
      const tileRetries = new WeakMap<HTMLImageElement, number>();
      nautical.on('tileerror', (event: L.TileErrorEvent) => {
        const tile = event.tile as HTMLImageElement;
        const attempts = tileRetries.get(tile) ?? 0;
        if (attempts >= 2) return;
        const next = attempts + 1;
        tileRetries.set(tile, next);
        window.setTimeout(() => {
          if (!tile.isConnected) return;
          try {
            const url = new URL(tile.src);
            url.searchParams.set('retry', String(next));
            tile.src = url.toString();
          } catch {
            // Leave the failed tile in place.
          }
        }, 400 * next);
      });

      const baseLayers: Record<string, L.TileLayer | L.TileLayer.WMS> = {
        Satellite: satellite,
        'Street map': street,
        [NAUTICAL_LAYER_NAME]: nautical,
      };

      let initialName = 'Satellite';
      try {
        const stored = localStorage.getItem(BASE_LAYER_STORAGE_KEY);
        if (stored && stored in baseLayers) initialName = stored;
      } catch { /* private mode */ }
      baseLayers[initialName].addTo(leafletMap);
      setChartLayerActive(initialName === NAUTICAL_LAYER_NAME);

      const collapsed = window.matchMedia('(max-width: 767px)').matches;
      L.control.layers(baseLayers, undefined, { position: 'topright', collapsed }).addTo(leafletMap);
      leafletMap.on('baselayerchange', (event: L.LayersControlEvent) => {
        try { localStorage.setItem(BASE_LAYER_STORAGE_KEY, event.name); } catch { /* private mode */ }
        setChartLayerActive(event.name === NAUTICAL_LAYER_NAME);
      });

      // Track center/zoom for FisherMap deep-link
      (map as LeafletMap).on('moveend', () => {
        const c = (map as LeafletMap).getCenter();
        const z = (map as LeafletMap).getZoom();
        setMapCenter({ lat: c.lat, lng: c.lng });
        setMapZoom(z);
      });

      // Click to drop pin
      (map as LeafletMap).on('click', (e: L.LeafletMouseEvent) => {
        setClickedLatLng({ lat: e.latlng.lat, lng: e.latlng.lng });
        setShowDropForm(true);
      });

      setMapInstance(map as LeafletMap);
    });

    return () => {
      if (map) {
        (map as LeafletMap).remove();
      }
    };
    // Only run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    window.__editPinCrop = (id: string) => setCropPinId(id);
    window.__sharePin = (id: string) => setSharePinId(id);
    return () => {
      delete window.__editPinCrop;
      delete window.__sharePin;
    };
  }, []);

  // Wire window.__deletePin for popup delete buttons
  useEffect(() => {
    window.__deletePin = async (id: string, photoUrl: string | null) => {
      const storageError = await removePinPhotoByUrl(supabase, photoUrl);
      if (storageError) {
        alert(storageError);
        return;
      }
      const { error } = await supabase.from('pins').delete().eq('id', id);
      if (error) {
        alert(error.message);
        return;
      }
      await loadPins();
    };
    return () => {
      delete window.__deletePin;
    };
  }, [supabase, loadPins]);

  // Add markers when pins or map changes
  useEffect(() => {
    if (!mapInstance) return;
    import('leaflet').then((L) => {
      const pinsGroup = pinsGroupRef.current;
      if (!pinsGroup) return;
      pinsGroup.clearLayers();

      pins.forEach((pin) => {
        const name = pin.profiles?.display_name ?? 'Member';
        const initials = name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();

        const icon = L.divIcon({
          html: `<div style="width:32px;height:32px;border-radius:50%;background:${colors['gold']};display:flex;align-items:center;justify-content:center;font-family:serif;font-size:11px;font-weight:600;color:${colors['green-deep']};border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3)">${initials}</div>`,
          className: '',
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const canDelete = role === 'admin' || pin.user_id === userId;

        const popupEl = document.createElement('div');

        if (pin.photo_url) {
          try {
            const url = new URL(pin.photo_url);
            if (url.protocol === 'https:') {
              const frame = document.createElement('div');
              frame.style.cssText = 'position:relative;width:100%;aspect-ratio:2/1;overflow:hidden;border-radius:8px;margin-bottom:6px;';
              const img = document.createElement('img');
              img.alt = pin.caption ?? 'Catch photo';
              const place = () => {
                const rect = frame.getBoundingClientRect();
                const crop = displayCrop(
                  pin,
                  { width: rect.width || 320, height: rect.height || 160 },
                  { width: img.naturalWidth || 1, height: img.naturalHeight || 1 },
                );
                placePinImage(img, frame, crop);
              };
              img.addEventListener('load', place);
              img.src = pin.photo_url;
              if (img.complete) place();
              frame.appendChild(img);
              popupEl.appendChild(frame);
            }
          } catch { /* invalid URL — skip image */ }
        }

        const caption = document.createElement('strong');
        caption.textContent = pin.caption ?? '';
        caption.style.fontFamily = 'serif';
        popupEl.appendChild(caption);

        const creditText = pinPhotoCredit(pin);
        if (creditText) {
          popupEl.appendChild(document.createElement('br'));
          const credit = document.createElement('span');
          credit.textContent = creditText;
          credit.style.cssText = 'font-family:serif;font-size:12px';
          popupEl.appendChild(credit);
        }

        if (pin.location_name) {
          popupEl.appendChild(document.createElement('br'));
          const location = document.createElement('span');
          location.textContent = pin.location_name;
          location.style.cssText = 'font-family:serif;font-size:12px';
          popupEl.appendChild(location);
        }

        if (canDelete) {
          popupEl.appendChild(document.createElement('br'));
          const deleteBtn = document.createElement('button');
          deleteBtn.textContent = 'Delete';
          deleteBtn.style.cssText = 'margin-top:6px;padding:3px 10px;background:#e8923a;color:white;border:none;border-radius:12px;font-family:serif;font-size:11px;cursor:pointer';
          deleteBtn.onclick = () => window.__deletePin?.(pin.id, pin.photo_url);
          popupEl.appendChild(deleteBtn);
        }

        if (pin.photo_url && (pin.user_id === userId || role === 'admin')) {
          const shareBtn = document.createElement('button');
          shareBtn.textContent = 'Share';
          shareBtn.style.cssText = 'margin-top:6px;margin-left:6px;padding:3px 10px;background:#c9a227;color:#301d0e;border:none;border-radius:12px;font-family:serif;font-size:11px;cursor:pointer';
          shareBtn.onclick = () => window.__sharePin?.(pin.id);
          popupEl.appendChild(shareBtn);
        }

        if (canCrop && pin.photo_url) {
          popupEl.appendChild(document.createElement('br'));
          const cropBtn = document.createElement('button');
          cropBtn.textContent = 'Adjust crop';
          cropBtn.style.cssText = 'margin-top:6px;padding:3px 10px;background:#0d2b3e;color:#eef6fb;border:none;border-radius:12px;font-family:serif;font-size:11px;cursor:pointer';
          cropBtn.onclick = () => window.__editPinCrop?.(pin.id);
          popupEl.appendChild(cropBtn);
        }

        const marker = L.marker([pin.lat, pin.lng], { icon, pane: 'pins' });
        marker.bindPopup(popupEl);
        if (pin.photo_url) marker.on('popupopen', () => {
          const photo = popupEl.querySelector('img');
          const photoFrame = photo?.parentElement;
          if (photo && photoFrame) {
            const rect = photoFrame.getBoundingClientRect();
            placePinImage(photo as HTMLImageElement, photoFrame, displayCrop(
              pin,
              { width: rect.width || 320, height: rect.height || 160 },
              { width: (photo as HTMLImageElement).naturalWidth || 1, height: (photo as HTMLImageElement).naturalHeight || 1 },
            ));
          }
        });
        pinsGroup.addLayer(marker);
      });
    });
  }, [mapInstance, pins, role, userId, canCrop]);

  useEffect(() => {
    if (role !== 'admin' || !showDropForm) return;
    let cancelled = false;
    void supabase
      .from('gallery_submissions')
      .select('id, caption, profiles!gallery_submissions_member_id_fkey(display_name)')
      .eq('status', 'approved')
      .order('submitted_at', { ascending: false })
      .limit(40)
      .then(({ data }) => {
        if (cancelled || !data) return;
        setGalleryPicks(data.map((row) => {
          const profile = row.profiles as { display_name: string | null } | { display_name: string | null }[] | null;
          const raw = Array.isArray(profile) ? profile[0]?.display_name : profile?.display_name;
          const caption = row.caption?.trim();
          const label = [publicMemberName(raw), caption].filter(Boolean).join(' — ');
          return { id: row.id, label, displayName: typeof raw === 'string' ? raw : null };
        }));
      });
    return () => { cancelled = true; };
  }, [role, showDropForm, supabase]);

  async function handleDropPin() {
    if (!clickedLatLng || !newPin.caption.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    if (newPin.catch_date > today) {
      alert('Catch date cannot be in the future.');
      return;
    }
    if (role === 'admin' && galleryPickId) {
      setSubmitting(true);
      const response = await fetch('/api/admin/pin-from-gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: galleryPickId,
          lat: clickedLatLng.lat,
          lng: clickedLatLng.lng,
          caption: newPin.caption.trim(),
          species: newPin.species.trim() || null,
          locationName: newPin.location_name.trim() || null,
          catchDate: newPin.catch_date || today,
        }),
      });
      const body = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        setSubmitting(false);
        alert(body?.error || 'Could not pin that gallery photo.');
        return;
      }
      setShowDropForm(false);
      setNewPin({ caption: '', location_name: '', species: '', catch_date: new Date().toISOString().slice(0, 10) });
      setClickedLatLng(null);
      setPinPhoto(null);
      setGalleryPickId('');
      await loadPins();
      setSubmitting(false);
      return;
    }
    if (!pinPhoto) {
      alert('Photo required — Please select a photo to post.');
      return;
    }
    const preparedPhoto = await prepareUploadFile(pinPhoto);
    if (preparedPhoto.error) {
      alert(preparedPhoto.error);
      return;
    }
    const photo = preparedPhoto.file;
    setSubmitting(true);
    const uploaded = await uploadPinPhoto(supabase, userId, photo);
    if ('error' in uploaded) {
      setSubmitting(false);
      alert(uploaded.error);
      return;
    }
    const { error } = await supabase.from('pins').insert({
      user_id: userId,
      caption: newPin.caption.trim(),
      location_name: newPin.location_name.trim() || null,
      species: newPin.species.trim() || null,
      catch_date: newPin.catch_date || today,
      lat: clickedLatLng.lat,
      lng: clickedLatLng.lng,
      photo_url: uploaded.path,
      flagged: false,
    });
    if (error) {
      await removeUploadedPinPhoto(supabase, uploaded.path);
      setSubmitting(false);
      alert(error.message);
      return;
    }
    setShowDropForm(false);
    setNewPin({ caption: '', location_name: '', species: '', catch_date: new Date().toISOString().slice(0, 10) });
    setClickedLatLng(null);
    setPinPhoto(null);
    await loadPins();
    setSubmitting(false);
  }

  // Update pending marker on map when clickedLatLng changes
  useEffect(() => {
    if (!mapInstance || !clickedLatLng) {
      pendingGroupRef.current?.clearLayers();
      pendingMarkerRef.current = null;
      return;
    }

    import('leaflet').then((L) => {
      const pendingGroup = pendingGroupRef.current;
      if (!pendingGroup) return;
      pendingGroup.clearLayers();

      const pendingIcon = L.divIcon({
        html: `<div style="width:40px;height:40px;border-radius:50%;background:${colors['amber']};display:flex;align-items:center;justify-content:center;font-size:20px;border:3px solid white;box-shadow:0 0 12px rgba(232,146,58,0.8),0 4px 12px rgba(0,0,0,0.3);animation:pulse 1.5s ease-in-out infinite">📍</div>`,
        className: '',
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const marker = L.marker([clickedLatLng.lat, clickedLatLng.lng], {
        icon: pendingIcon,
        draggable: true,
        pane: 'pins',
      });
      pendingGroup.addLayer(marker);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        setClickedLatLng({ lat: pos.lat, lng: pos.lng });
      });

      pendingMarkerRef.current = marker;
    });
  }, [mapInstance, clickedLatLng]);

  function handleRequestGeolocation() {
    if (!navigator.geolocation) {
      setGeoStatus('Click the map to place your pin.');
      return;
    }
    setGeoStatus('Locating…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setClickedLatLng({ lat: latitude, lng: longitude });
        mapInstance?.setView([latitude, longitude], 14);
        setShowDropForm(true);
        setGeoStatus('Located! Drag the pin to adjust.');
      },
      () => {
        setGeoStatus('Click the map to place your pin.');
      },
      { timeout: 8000 },
    );
  }

  function handleSearchLocation(query: string) {
    setSearchQuery(query);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (!query.trim()) return;

    searchTimeoutRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&email=info@bayoucharity.org`
        );
        const data = await res.json();
        if (data[0]) {
          const lat = parseFloat(data[0].lat);
          const lon = parseFloat(data[0].lon);
          setClickedLatLng({ lat, lng: lon });
          mapInstance?.setView([lat, lon], 14);
          setShowDropForm(true);
          setGeoStatus('Located! Drag the pin to adjust.');
        }
      } catch {
        // geocoding failed silently
      }
      setSearching(false);
    }, 300);
  }

  const fisherMapUrl = `https://fishermap.org/?lat=${mapCenter.lat.toFixed(4)}&lng=${mapCenter.lng.toFixed(4)}&zoom=${mapZoom}`;

  function openCatchForm() {
    handleRequestGeolocation();
    setShowDropForm(true);
    window.setTimeout(() => {
      document.getElementById('drop-pin-form')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  }

  return (
    <div className="space-y-4">
      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.15); opacity: 0.85; }
        }
      `}</style>
      <section className="rounded-2xl border border-gold/30 bg-gradient-to-br from-cream to-amber/10 dark:from-green-deep/70 dark:to-green-water/20 px-5 py-5 md:px-6 md:py-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <span aria-hidden="true" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber/15 text-amber">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" strokeLinejoin="round" />
              <circle cx="12" cy="10" r="2.2" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl md:text-3xl text-green-deep dark:text-cream">Put your catch on the map</h2>
            <p className="font-serif text-sm md:text-base text-text-dark dark:text-cream/85 mt-2">
              Every photo you pin helps build our community fishing almanac. Snap it, pin it, share it.
            </p>
            <p className="font-serif text-sm text-text-dark dark:text-cream/85 mt-2">
              When you post a photo or share a catch, tell us what you saw on the water: wind, water clarity, tide, bait, and what was biting. Your report helps every member fish smarter.
            </p>
            <p className="mt-3">
              <span className="inline-block rounded-full bg-amber px-3 py-1 font-serif text-xs font-semibold text-white">Coming in future seasons</span>
            </p>
            <p className="font-serif text-sm text-text-dark dark:text-cream/85 mt-2">
              In the years ahead, you&apos;ll be able to flip between seasons and see where fish were biting that time of year.
            </p>
            <button
              type="button"
              onClick={openCatchForm}
              className="mt-4 w-full sm:w-auto px-5 py-2.5 bg-amber hover:bg-amber/90 text-white font-serif text-sm rounded-full transition-all hover:scale-[1.02]"
            >
              Drop a pin &amp; post a catch
            </button>
          </div>
        </div>
      </section>
      {/* Season + year filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="flex gap-1 flex-wrap">
          {SEASONS.map((s) => (
            <button
              key={s}
              onClick={() => setSeason(s)}
              className={[
                'px-3 py-1.5 rounded-full text-xs font-serif transition-colors',
                season === s
                  ? 'bg-gold text-green-deep font-semibold'
                  : 'bg-cream dark:bg-green-water text-text-mid dark:text-cream/70 hover:text-amber',
              ].join(' ')}
            >
              {s}
            </button>
          ))}
        </div>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="ml-auto px-3 py-1.5 rounded-full text-xs font-serif bg-cream dark:bg-green-water text-text-dark dark:text-cream border border-gold/20 focus:outline-none focus:ring-2 focus:ring-amber/40"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Search + Geolocation bar */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Search location…"
            value={searchQuery}
            onChange={(e) => handleSearchLocation(e.target.value)}
            className="w-full bg-cream dark:bg-green-deep/60 rounded-full px-4 py-2 font-serif text-text-dark dark:text-cream text-sm focus:outline-none focus:ring-2 focus:ring-amber/40 pr-8"
          />
          {searching && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-text-mid">…</span>
          )}
        </div>
        <button
          onClick={handleRequestGeolocation}
          className="px-4 py-2 bg-green-water/20 hover:bg-green-water/40 text-green-water dark:text-cream font-serif text-sm rounded-full transition-colors"
        >
          Use My Location
        </button>
        {geoStatus && (
          <span className="text-xs text-text-mid dark:text-cream/60 font-serif">{geoStatus}</span>
        )}
      </div>

      {/* Map container */}
      <div
        className="relative rounded-2xl overflow-hidden shadow-md border border-gold/10"
        style={{ height: 'calc(100vh - 14rem)', isolation: 'isolate' }}
      >
        <div ref={mapRef} className="w-full h-full" />
        {chartLayerActive && (
          <div className="absolute top-3 left-3 z-[1000] pointer-events-none">
            <p className="text-xs font-serif text-green-deep bg-cream/95 border border-amber rounded-full px-3 py-1 shadow-sm">
              Not for navigation
            </p>
          </div>
        )}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[1000] text-center">
          <p className="text-xs text-white/80 bg-green-deep/60 backdrop-blur-sm rounded-full px-3 py-1 font-serif">
            {clickedLatLng
              ? `📍 ${clickedLatLng.lat.toFixed(5)}, ${clickedLatLng.lng.toFixed(5)}`
              : 'Click the map to place your pin.'}
          </p>
        </div>
      </div>

      {/* Actions row */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <button
          onClick={openCatchForm}
          className="px-4 py-2 bg-amber hover:bg-amber/90 text-white font-serif text-sm rounded-full transition-all hover:scale-[1.02]"
        >
          + Drop a Pin &amp; Post a Catch
        </button>
        <a
          href={fisherMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber hover:underline font-serif text-sm"
        >
          View Depth Chart on FisherMap ↗
        </a>
      </div>

      {/* Drop pin form */}
      <AnimatePresence>
        {showDropForm && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            id="drop-pin-form"
            className="bg-white dark:bg-green-water rounded-2xl p-5 border border-gold/10 space-y-3"
          >
            <h3 className="font-display text-lg text-green-deep dark:text-cream">Drop a Pin</h3>
            <p className="font-serif text-sm text-text-mid dark:text-cream/70">
              When you post a photo or share a catch, tell us what you saw on the water: wind, water clarity, tide, bait, and what was biting. Your report helps every member fish smarter.
            </p>
            {clickedLatLng && (
              <p className="text-xs text-text-mid dark:text-cream/60 font-serif">
                Location: {clickedLatLng.lat.toFixed(4)}, {clickedLatLng.lng.toFixed(4)}
              </p>
            )}
            <input
              type="text"
              placeholder="What did you see out there? Wind, water, tide, what was biting..."
              value={newPin.caption}
              onChange={(e) => setNewPin((p) => ({ ...p, caption: e.target.value }))}
              className="w-full bg-cream dark:bg-green-deep/60 rounded-xl px-4 py-2.5 font-serif text-text-dark dark:text-cream text-sm focus:outline-none focus:ring-2 focus:ring-amber/40"
            />
            <input
              type="text"
              placeholder="What species?"
              value={newPin.species}
              onChange={(e) => setNewPin((p) => ({ ...p, species: e.target.value }))}
              className="w-full bg-cream dark:bg-green-deep/60 rounded-xl px-4 py-2.5 font-serif text-text-dark dark:text-cream text-sm focus:outline-none focus:ring-2 focus:ring-amber/40"
            />
            <div>
              <label className="block text-xs font-semibold text-text-mid dark:text-cream/60 mb-1">Catch date</label>
              <input
                type="date"
                value={newPin.catch_date}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setNewPin((p) => ({ ...p, catch_date: e.target.value }))}
                className="w-full bg-cream dark:bg-green-deep/60 rounded-xl px-4 py-2.5 font-serif text-text-dark dark:text-cream text-sm focus:outline-none focus:ring-2 focus:ring-amber/40"
              />
            </div>
            <textarea
              placeholder="Location name (optional)"
              value={newPin.location_name}
              onChange={(e) => setNewPin((p) => ({ ...p, location_name: e.target.value }))}
              rows={2}
              className="w-full bg-cream dark:bg-green-deep/60 rounded-xl px-4 py-2.5 font-serif text-text-dark dark:text-cream text-sm resize-none focus:outline-none focus:ring-2 focus:ring-amber/40"
            />
            {role === 'admin' && (
              <div>
                <label className="block text-xs font-semibold text-text-mid dark:text-cream/60 mb-1" htmlFor="public-gallery-photo">Public gallery photo</label>
                <select
                  id="public-gallery-photo"
                  value={galleryPickId}
                  onChange={(e) => setGalleryPickId(e.target.value)}
                  className="w-full bg-cream dark:bg-green-deep/60 rounded-xl px-4 py-2.5 font-serif text-text-dark dark:text-cream text-sm focus:outline-none focus:ring-2 focus:ring-amber/40"
                >
                  <option value="">Upload my own photo</option>
                  {galleryPicks.map((pick) => (
                    <option key={pick.id} value={pick.id}>{pick.label}</option>
                  ))}
                </select>
                {galleryPickId && (
                  <p className="mt-1 font-serif text-xs text-text-mid dark:text-cream/60">
                    {photoCreditLine(galleryPicks.find((pick) => pick.id === galleryPickId)?.displayName)}
                  </p>
                )}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-text-mid dark:text-cream/60 mb-1">Photo {galleryPickId ? '' : <span className="text-amber">*</span>}</label>
              <input
                type="file"
                accept={ACCEPTED_IMAGE_ACCEPT}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  if (!file) {
                    setPinPhoto(null);
                    return;
                  }
                  void prepareUploadFile(file).then((prepared) => {
                    if (prepared.error) {
                      alert(prepared.error);
                      e.target.value = '';
                      setPinPhoto(null);
                      return;
                    }
                    setPinPhoto(prepared.file);
                  });
                }}
                className="block w-full text-sm text-text-dark file:mr-2 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber/20 file:text-amber hover:file:bg-amber/30"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleDropPin}
                disabled={submitting || !newPin.caption.trim() || (!pinPhoto && !galleryPickId)}
                className="px-5 py-2 bg-amber hover:bg-amber/90 text-white font-serif text-sm rounded-full transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Saving…' : 'Post Pin'}
              </button>
              <button
                onClick={() => { setShowDropForm(false); setClickedLatLng(null); }}
                className="px-5 py-2 bg-cream dark:bg-green-deep text-text-mid dark:text-cream/70 font-serif text-sm rounded-full transition-all"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {sharePinId && (
        <div className="fixed bottom-4 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-3 rounded-full bg-white px-4 py-2 shadow-lg dark:bg-green-deep">
          <PhotoShare kind="pin" id={sharePinId} />
          <button type="button" onClick={() => setSharePinId(null)} className="font-serif text-sm text-text-mid">
            Close
          </button>
        </div>
      )}
      {canCrop && cropPinId && (() => {
        const pin = pins.find((item) => item.id === cropPinId && item.photo_url);
        if (!pin?.photo_url) return null;
        return (
          <PinCropEditor
            pin={{
              id: pin.id,
              photo_url: pin.photo_url,
              caption: pin.caption,
              photo_crop_x: pin.photo_crop_x,
              photo_crop_y: pin.photo_crop_y,
              photo_crop_zoom: pin.photo_crop_zoom,
            }}
            onClose={() => setCropPinId(null)}
            onSaved={(crop) => {
              setPins((current) => current.map((item) => item.id === pin.id
                ? { ...item, photo_crop_x: crop?.x ?? null, photo_crop_y: crop?.y ?? null, photo_crop_zoom: crop?.zoom ?? null }
                : item));
              setCropPinId(null);
            }}
          />
        );
      })()}
    </div>
  );
}

