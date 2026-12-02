import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import './App.css'

// ==========================================
// GANTI DENGAN URL DAN PUBLISHABLE KEY ANDA
// ==========================================
const supabaseUrl = 'https://blylbxwufvjwupgidzox.supabase.co'
const supabaseKey = 'sb_publishable_vgqG7efEwJvRQIL9obf4Zg_RzGo4dGf'
const supabase = createClient(supabaseUrl, supabaseKey)
// ==========================================

// Daftar Service Area
const LIST_AREA = [
  "BANTAR GEBANG", "CIBITUNG", "CIKAMPEK", "CIKARANG", 
  "KARAWANG", "LEMAH ABANG", "PURWAKARTA", "SUKARESMI", "TARUMA JAYA"
]

// Daftar Tematik
const LIST_TEMATIK = [
  "Audit Warehouse",
  "Audit K3",
  "Audit Finance",
  "Audit Lapangan"
]

function App() {
  // State untuk Form
  const [serviceArea, setServiceArea] = useState('')
  const [tematik, setTematik] = useState('')
  const [lokasi, setLokasi] = useState('')
  const [project, setProject] = useState('')
  const [tindakan, setTindakan] = useState('')
  
  // State untuk Dropdown Kustom Service Area
  const [showAreaList, setShowAreaList] = useState(false)
  const [filteredAreas, setFilteredAreas] = useState(LIST_AREA)

  // State untuk Dropdown Kustom Tematik
  const [showTematikList, setShowTematikList] = useState(false)

  // State untuk GPS
  const [coords, setCoords] = useState({ lat: null, lng: null })
  const [gpsStatus, setGpsStatus] = useState('Mencari lokasi...')

  // State untuk Foto & Proses Submit
  const [file, setFile] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // ==========================================
  // FITUR GPS REALTIME
  // ==========================================
  useEffect(() => {
    let watchId;
    if (navigator.geolocation) {
      setGpsStatus('Mencari lokasi...');
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
          setGpsStatus('Terkunci (Realtime)');
        },
        (error) => {
          setGpsStatus('Gagal. Pastikan GPS & Izin aktif.');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setGpsStatus('Geolocation tidak didukung browser ini.');
    }
    return () => { if (watchId) navigator.geolocation.clearWatch(watchId); };
  }, []);

  // Fungsi saat mengetik Service Area
  const handleAreaChange = (e) => {
    const value = e.target.value;
    setServiceArea(value);
    
    if (value === '') {
      setFilteredAreas(LIST_AREA);
    } else {
      const filtered = LIST_AREA.filter(area => 
        area.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredAreas(filtered);
    }
  };

  // ==========================================
  // FUNGSI KIRIM LAPORAN
  // ==========================================
  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      let fotoUrl = null
      if (file) {
        const fileExt = file.name.split('.').pop()
        const fileName = `${Date.now()}.${fileExt}`
        const { error: uploadError } = await supabase.storage.from('eviden').upload(fileName, file)
        if (uploadError) throw uploadError
        const { data: { publicUrl } } = supabase.storage.from('eviden').getPublicUrl(fileName)
        fotoUrl = publicUrl
      }

      const { error } = await supabase.from('laporan').insert([{
        service_area: serviceArea, tematik: tematik, lokasi: lokasi, project: project, tindakan: tindakan,
        latitude: coords.lat, longitude: coords.lng, foto_url: fotoUrl
      }])

      if (error) throw error
      alert("Laporan berhasil dikirim!")
      setServiceArea(''); setTematik(''); setLokasi(''); setProject(''); setTindakan(''); setFile(null);
    } catch (error) {
      alert("Gagal mengirim data: " + error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputStyle = {
    width: '100%', padding: '8px', marginTop: '5px', boxSizing: 'border-box', 
    borderRadius: '4px', border: '1px solid #ccc', backgroundColor: '#fff', color: '#000'
  }

  return (
    <div style={{ maxWidth: '600px', margin: '20px auto', fontFamily: 'sans-serif', padding: '0 15px' }}>
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0 }}>Rekap Turlap Harian</h2>
        <p style={{ color: '#666', fontSize: '14px' }}>Isi data laporan lapangan Anda</p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        
        {/* Identitas Petugas */}
        <div style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', backgroundColor: '#fff' }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', color: '#000' }}>👤 Identitas Petugas</h3>
          <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#000' }}>Service Area *</label>
          
          <div style={{ position: 'relative' }}>
            <input 
              type="text" 
              value={serviceArea} 
              onChange={handleAreaChange} 
              onFocus={() => setShowAreaList(true)}
              onBlur={() => setTimeout(() => setShowAreaList(false), 300)}
              required 
              style={inputStyle} 
              placeholder="Ketik atau pilih service area..." 
            />
            {showAreaList && (
              <div style={{
                position: 'absolute', top: '100%', left: '0', right: '0', backgroundColor: '#fff', 
                border: '1px solid #ccc', borderRadius: '4px', zIndex: 9999, maxHeight: '200px', 
                overflowY: 'auto', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', marginTop: '2px'
              }}>
                {filteredAreas.length > 0 ? (
                  filteredAreas.map((area, index) => (
                    <div key={index} onMouseDown={(e) => { e.preventDefault(); setServiceArea(area); setShowAreaList(false); }}
                      style={{ padding: '12px 10px', cursor: 'pointer', borderBottom: '1px solid #eee', color: '#000', fontSize: '15px' }}>
                      {area}
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '10px', color: '#888' }}>Area "{serviceArea}" tidak ditemukan (Akan tetap tersimpan)</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Lokasi & Waktu */}
        <div style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', backgroundColor: '#fff' }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', color: '#000' }}>📍 Lokasi & Waktu</h3>
          <div style={{ fontSize: '14px', color: '#000' }}>
            Status GPS: <strong style={{ color: gpsStatus.includes('Terkunci') ? 'green' : 'orange' }}>{gpsStatus}</strong>
          </div>
          <p style={{ fontSize: '13px', color: '#555', margin: '5px 0' }}>Lat: {coords.lat || '-'} | Lng: {coords.lng || '-'}</p>
          <p style={{ fontSize: '13px', color: '#555', margin: 0 }}>🕒 {new Date().toLocaleString('id-ID')}</p>
        </div>

        {/* Detail Turlap */}
        <div style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', backgroundColor: '#fff', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#000' }}>📋 Detail Turlap</h3>
          
          {/* DROPDOWN KUSTOM TEMATIK */}
          <div>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#000' }}>Tematik *</label>
            <div style={{ position: 'relative' }}>
              <input 
                type="text" 
                value={tematik} 
                onChange={(e) => setTematik(e.target.value)} 
                onFocus={() => setShowTematikList(true)}
                onBlur={() => setTimeout(() => setShowTematikList(false), 300)}
                required 
                style={inputStyle} 
                placeholder="-- Pilih Tematik --" 
              />
              {showTematikList && (
                <div style={{
                  position: 'absolute', top: '100%', left: '0', right: '0', backgroundColor: '#fff', 
                  border: '1px solid #ccc', borderRadius: '4px', zIndex: 9999, maxHeight: '200px', 
                  overflowY: 'auto', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', marginTop: '2px'
                }}>
                  {LIST_TEMATIK.map((item, index) => (
                    <div key={index} onMouseDown={(e) => { e.preventDefault(); setTematik(item); setShowTematikList(false); }}
                      style={{ padding: '12px 10px', cursor: 'pointer', borderBottom: '1px solid #eee', color: '#000', fontSize: '15px' }}>
                      {item}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#000' }}>Lokasi *</label>
            <textarea value={lokasi} onChange={(e) => setLokasi(e.target.value)} required style={{...inputStyle, height: '60px'}} placeholder="Masukkan alamat lokasi turlap..."></textarea>
          </div>
          <div>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#000' }}>Project / Tiket</label>
            <input type="text" value={project} onChange={(e) => setProject(e.target.value)} style={inputStyle} placeholder="Nama project / nomor tiket..." />
          </div>
          <div>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#000' }}>Action to Be Taken</label>
            <textarea value={tindakan} onChange={(e) => setTindakan(e.target.value)} style={{...inputStyle, height: '60px'}} placeholder="Tindakan yang akan dilakukan..."></textarea>
          </div>
        </div>

        {/* Upload Foto */}
        <div style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', backgroundColor: '#fff' }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', color: '#000' }}>📸 Upload Foto Eviden</h3>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} style={{ display: 'block', width: '100%', padding: '10px', border: '1px dashed #ccc', borderRadius: '4px', backgroundColor: '#f9f9f9', boxSizing: 'border-box', color: '#000' }} />
        </div>

        {/* Tombol Submit */}
        <button type="submit" disabled={isSubmitting || !coords.lat} style={{ padding: '12px', backgroundColor: (isSubmitting || !coords.lat) ? '#999' : '#4f46e5', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold', cursor: (isSubmitting || !coords.lat) ? 'not-allowed' : 'pointer' }}>
          {!coords.lat ? '⏳ Menunggu GPS...' : (isSubmitting ? 'Mengirim...' : 'Kirim Laporan')}
        </button>
      </form>
    </div>
  )
}

export default App