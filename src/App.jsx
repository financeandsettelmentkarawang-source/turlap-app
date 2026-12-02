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

function App() {
  // State untuk Form
  const [serviceArea, setServiceArea] = useState('')
  const [tematik, setTematik] = useState('')
  const [lokasi, setLokasi] = useState('')
  const [project, setProject] = useState('')
  const [tindakan, setTindakan] = useState('')
  
  // State untuk GPS
  const [coords, setCoords] = useState({ lat: null, lng: null })
  const [gpsStatus, setGpsStatus] = useState('Mencari lokasi...')

  // State untuk Foto & Proses Submit
  const [file, setFile] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // ==========================================
  // FITUR GPS REALTIME (watchPosition)
  // ==========================================
  useEffect(() => {
    let watchId;

    if (navigator.geolocation) {
      setGpsStatus('Mencari lokasi...');
      
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          setCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setGpsStatus('Terkunci (Realtime)');
        },
        (error) => {
          console.error(error);
          setGpsStatus('Gagal. Pastikan GPS & Izin aktif.');
        },
        {
          enableHighAccuracy: true, // Akurasi tinggi
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      setGpsStatus('Geolocation tidak didukung browser ini.');
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  // ==========================================
  // FUNGSI KIRIM LAPORAN
  // ==========================================
  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      let fotoUrl = null

      // 1. Upload Foto jika ada
      if (file) {
        const fileExt = file.name.split('.').pop()
        const fileName = `${Date.now()}.${fileExt}`
        
        const { error: uploadError } = await supabase.storage
          .from('eviden')
          .upload(fileName, file)

        if (uploadError) throw uploadError

        const { data: { publicUrl } } = supabase.storage
          .from('eviden')
          .getPublicUrl(fileName)
          
        fotoUrl = publicUrl
      }

      // 2. Simpan Data ke Database
      const { error } = await supabase
        .from('laporan')
        .insert([{
          service_area: serviceArea,
          tematik: tematik,
          lokasi: lokasi,
          project: project,
          tindakan: tindakan,
          latitude: coords.lat,
          longitude: coords.lng,
          foto_url: fotoUrl
        }])

      if (error) throw error

      alert("Laporan berhasil dikirim!")
      // Reset form
      setServiceArea(''); setTematik(''); setLokasi(''); setProject(''); setTindakan(''); setFile(null);
      
    } catch (error) {
      alert("Gagal mengirim data: " + error.message)
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Style dasar untuk input agar teks berwarna hitam dan background putih
  const inputStyle = {
    width: '100%', 
    padding: '8px', 
    marginTop: '5px', 
    boxSizing: 'border-box', 
    borderRadius: '4px', 
    border: '1px solid #ccc',
    backgroundColor: '#fff', // Background putih
    color: '#000'            // Teks hitam (agar terlihat)
  }

  return (
    <div style={{ maxWidth: '600px', margin: '20px auto', fontFamily: 'sans-serif', padding: '0 15px' }}>
      
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0 }}>Rekap Turlap Harian</h2>
        <p style={{ color: '#666', fontSize: '14px' }}>Isi data laporan lapangan Anda</p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        
        {/* Identitas Petugas */}
        <div style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', backgroundColor: '#fff' }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', color: '#000' }}>👤 Identitas Petugas</h3>
          <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#000' }}>Service Area *</label>
          
          {/* INPUT DENGAN SARAN (Datalist) */}
          <input 
            type="text" 
            list="service-area-list" 
            value={serviceArea} 
            onChange={(e) => setServiceArea(e.target.value)} 
            required 
            style={inputStyle} 
            placeholder="Ketik atau pilih service area..." 
          />
          
          <datalist id="service-area-list">
            <option value="BANTAR GEBANG" />
            <option value="CIBITUNG" />
            <option value="CIKAMPEK" />
            <option value="CIKARANG" />
            <option value="KARAWANG" />
            <option value="LEMAH ABANG" />
            <option value="PURWAKARTA" />
            <option value="SUKARESMI" />
            <option value="TARUMA JAYA" />
          </datalist>
        </div>

        {/* Lokasi & Waktu */}
        <div style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', backgroundColor: '#fff' }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', color: '#000' }}>📍 Lokasi & Waktu</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px' }}>
            <span style={{ color: '#000' }}>Status GPS: <strong style={{ color: gpsStatus.includes('Terkunci') ? 'green' : 'orange' }}>{gpsStatus}</strong></span>
          </div>
          <p style={{ fontSize: '13px', color: '#555', margin: '5px 0' }}>
            Lat: {coords.lat || '-'} | Lng: {coords.lng || '-'}
          </p>
          <p style={{ fontSize: '13px', color: '#555', margin: 0 }}>
            🕒 {new Date().toLocaleString('id-ID')}
          </p>
        </div>

        {/* Detail Turlap */}
        <div style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', backgroundColor: '#fff', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', color: '#000' }}>📋 Detail Turlap</h3>
          
          <div>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#000' }}>Tematik *</label>
            <select 
              value={tematik} 
              onChange={(e) => setTematik(e.target.value)} 
              required
              style={inputStyle}
            >
              <option value="">-- Pilih Tematik --</option>
              <option value="Tematik 1">Tematik 1</option>
              <option value="Tematik 2">Tematik 2</option>
              <option value="Tematik 3">Tematik 3</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#000' }}>Lokasi *</label>
            <textarea 
              value={lokasi} 
              onChange={(e) => setLokasi(e.target.value)} 
              required
              style={{...inputStyle, height: '60px'}} 
              placeholder="Masukkan alamat lokasi turlap..."
            ></textarea>
          </div>

          <div>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#000' }}>Project / Tiket</label>
            <input 
              type="text" 
              value={project} 
              onChange={(e) => setProject(e.target.value)}
              style={inputStyle} 
              placeholder="Nama project / nomor tiket..." 
            />
          </div>

          <div>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#000' }}>Action to Be Taken</label>
            <textarea 
              value={tindakan} 
              onChange={(e) => setTindakan(e.target.value)}
              style={{...inputStyle, height: '60px'}} 
              placeholder="Tindakan yang akan dilakukan..."
            ></textarea>
          </div>
        </div>

        {/* Upload Foto */}
        <div style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', backgroundColor: '#fff' }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', color: '#000' }}>📸 Upload Foto Eviden</h3>
          <input 
            type="file" 
            accept="image/*" 
            onChange={(e) => setFile(e.target.files[0])} 
            style={{ display: 'block', width: '100%', padding: '10px', border: '1px dashed #ccc', borderRadius: '4px', backgroundColor: '#f9f9f9', boxSizing: 'border-box', color: '#000' }} 
          />
        </div>

        {/* Tombol Submit (Terkunci jika GPS belum dapat) */}
        <button 
          type="submit" 
          disabled={isSubmitting || !coords.lat}
          style={{ 
            padding: '12px', 
            backgroundColor: (isSubmitting || !coords.lat) ? '#999' : '#4f46e5', 
            color: 'white', 
            border: 'none', 
            borderRadius: '8px', 
            fontSize: '16px', 
            fontWeight: 'bold', 
            cursor: (isSubmitting || !coords.lat) ? 'not-allowed' : 'pointer' 
          }}>
          {!coords.lat ? '⏳ Menunggu GPS...' : (isSubmitting ? 'Mengirim...' : 'Kirim Laporan')}
        </button>
      </form>
    </div>
  )
}

export default App