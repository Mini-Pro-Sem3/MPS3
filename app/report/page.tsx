'use client';
import { useState } from 'react';
import AccountBar from '@/components/AccountBar';
import Shell from '@/components/Shell';
import { api, deviceId, useAuth } from '@/lib/client';

const CATEGORIES = [
  'Overflowing Dustbin',
  'Illegal Dumping',
  'Roadside Garbage',
  'Missed Collection',
  'Blocked Drain / Gutter',
  'Street Sweeping Needed',
  'Dead Animal Removal',
  'Construction & Demolition Waste',
  'Hazardous / Biomedical Waste',
  'Burning of Garbage',
  'Public Toilet Maintenance',
  'Broken / Missing Dustbin',
  'Other',
];

export default function Report() {
  const { user } = useAuth();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [customName, setCustomName] = useState<string | null>(null);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [pos, setPos] = useState<{ lat: number; lng: number }>();
  const reporterName = customName ?? user?.name ?? '';

  async function shrinkPhoto(file: File): Promise<File> {
    if (file.size <= 1024 * 1024) return file;
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      bmp.close();
      const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.82));
      if (!blob || blob.size >= file.size) return file;
      return new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' });
    } catch {
      return file;
    }
  }

  const locate = () => navigator.geolocation.getCurrentPosition(
    p => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
    () => setMsg('Location unavailable. Type the address instead.'));
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const chosenCategory = category === 'Other' ? customCategory.trim() : category;
    if (!chosenCategory) {
      setMsg('Please enter your complaint type.');
      return;
    }
    const cleanName = reporterName.trim();
    if (!cleanName) {
      setMsg('Please enter your user name.');
      return;
    }
    const el = e.currentTarget, form = new FormData(el);
    const rawFiles = form.getAll('photos').filter((f): f is File => f instanceof File && (f.size > 0 || f.name !== ''));
    if (rawFiles.length > 4) {
      setMsg('Up to 4 photos allowed.');
      return;
    }
    form.delete('photos');
    setBusy(true);
    setMsg('');
    try {
      let totalBytes = 0;
      for (const f of rawFiles) {
        const readyFile = await shrinkPhoto(f);
        totalBytes += readyFile.size;
        form.append('photos', readyFile);
      }
      if (totalBytes > 4 * 1024 * 1024) {
        setMsg('Total photo size exceeds 4 MB. Please select fewer or smaller images.');
        setBusy(false);
        return;
      }
      form.set('category', chosenCategory);
      form.set('reporter_name', cleanName);
      form.set('reporter_id', user?.id ?? deviceId());
      if (pos) { form.set('lat', String(pos.lat)); form.set('lng', String(pos.lng)); }
      const c = await api('/api/complaints', { method: 'POST', body: form });
      setMsg(`Report submitted. Your complaint ID is ${c.id}.`);
      el.reset();
      setCustomName(null);
      setCategory(CATEGORIES[0]);
      setCustomCategory('');
      setPos(undefined);
    } catch (err) { setMsg((err as Error).message); }
    setBusy(false);
  }
  return (
    <Shell title="Tell us what you found.">
      <AccountBar />
      <form onSubmit={submit} className="card space-y-4">
        <label className="block">User name
          <input
            name="reporter_name"
            required
            maxLength={80}
            value={reporterName}
            onChange={e => setCustomName(e.target.value)}
            placeholder="Your name (shown on this complaint)"
            className="field"
          />
        </label>
        <label className="block">Photos (up to 4)<input name="photos" type="file" accept="image/jpeg,image/png" multiple className="field" /></label>
        <label className="block">Complaint category
          <select name="category" value={category} onChange={e => setCategory(e.target.value)} className="field">
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        {category === 'Other' && (
          <label className="block">Specify your complaint
            <input
              name="custom_category"
              required
              maxLength={100}
              value={customCategory}
              onChange={e => setCustomCategory(e.target.value)}
              placeholder="Enter your own complaint type (e.g., Foul odor from sewer)"
              className="field"
            />
          </label>
        )}
        <textarea name="description" required rows={4} placeholder="What did you notice?" className="field" />
        <input name="location" required placeholder="Street or landmark" className="field" />
        <input name="ward" placeholder="Ward (optional)" className="field" />
        <button type="button" onClick={locate} className="btn-light">{pos ? 'Location added' : 'Use my location'}</button>
        <div><button disabled={busy} className="btn">{busy ? 'Submitting…' : 'Submit report'}</button></div>
        <p role="status">{msg}</p>
      </form>
    </Shell>
  );
}
