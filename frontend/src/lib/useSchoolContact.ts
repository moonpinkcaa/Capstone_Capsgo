import { useEffect, useState } from 'react';
import api from './api';
import { SCHOOL_INFO } from './schoolInfo';

type PublicProfile = { publicEmail?: string | null; publicPhone?: string | null };

// Satu permintaan untuk seluruh halaman publik (footer, beranda, kontak, profil).
let cache: Promise<PublicProfile> | null = null;

function loadProfile() {
  if (!cache) cache = api.get('/public/school-profile').then((response) => response.data || {}).catch(() => { cache = null; return {}; });
  return cache;
}

/** Email & nomor resmi sekolah dari database (Profil Sekolah di Portal Operator), dengan cadangan data bawaan. */
export function useSchoolContact() {
  const [profile, setProfile] = useState<PublicProfile>({});
  useEffect(() => {
    let active = true;
    void loadProfile().then((data) => { if (active) setProfile(data); });
    return () => { active = false; };
  }, []);
  return {
    email: profile.publicEmail?.trim() || SCHOOL_INFO.email,
    phone: profile.publicPhone?.trim() || SCHOOL_INFO.phone,
  };
}
