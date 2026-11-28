import { useEffect, useState } from 'react';
import api from '../../lib/api';

export default function Contact() {
  const [profile, setProfile] = useState<any>(null);
  useEffect(() => { api.get('/public/school-profile').then(r => setProfile(r.data)); }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Kontak Sekolah</h1>
      <div className="bg-white p-8 rounded-xl border border-slate-200 space-y-4">
        {profile?.address && <div><span className="font-semibold">Alamat:</span> {profile.address}</div>}
        {profile?.publicPhone && <div><span className="font-semibold">Telepon:</span> {profile.publicPhone}</div>}
        {profile?.publicEmail && <div><span className="font-semibold">Email:</span> {profile.publicEmail}</div>}
        {!profile && <p className="text-slate-400">Memuat...</p>}
      </div>
    </div>
  );
}
