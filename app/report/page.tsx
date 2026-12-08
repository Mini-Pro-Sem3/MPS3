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
    form.set('category', chosenCategory);
    form.set('reporter_name', cleanName);
    form.set('reporter_id', user?.id ?? deviceId());
    if (pos) { form.set('lat', String(pos.lat)); form.set('lng', String(pos.lng)); }
    setBusy(true);
    setMsg('');
    try {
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
