import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import imageCompression from 'browser-image-compression'
import './App.css'

// ==========================================
// GANTI DENGAN URL DAN PUBLISHABLE KEY ANDA
// ==========================================
const supabaseUrl = 'https://blylbxwufvjwupgidzox.supabase.co'
const supabaseKey = 'sb_publishable_vgqG7efEwJvRQIL9obf4Zg_RzGo4dGf'
const supabase = createClient(supabaseUrl, supabaseKey)
// ==========================================

// Daftar Data
const LIST_AREA = ["BANTAR GEBANG", "CIBITUNG", "CIKAMPEK", "CIKARANG", "KARAWANG", "LEMAH ABANG", "PURWAKARTA", "SUKARESMI", "TARUMA JAYA"]
const LIST_TEMATIK = ["Audit Warehouse", "Audit K3", "Audit Finance", "Audit Lapangan"]
const LIST_DIVISI = ["OFF-3 FINANCE AND SETTELMENT", "OFF-3 FA", "OFF-3 BUSSINESS SUPPORT", "STAFF FINANCE", "STAFF SHARED SERVICE"]

function App() {
  // State Form
  const [serviceArea, setServiceArea] = useState('')
  const [tematik, setTematik] = useState('')
  const [lokasi, setLokasi] = useState('')
  const [project, setProject] = useState('')
  const [tindakan, setTindakan] = useState('')
  const [temuan, setTemuan] = useState('') // State untuk Temuan
  
  // State Dropdown
  const [showAreaList, setShowAreaList] = useState(false)
  const [filteredAreas, setFilteredAreas] = useState(LIST_AREA)
  const [showTematikList, setShowTematikList] = useState(false)
  
  // State Peserta
  const [peserta, setPeserta] = useState([{ nik: '', telegram: '', divisi: '' }])
  const [activeDivisiIndex, setActiveDivisiIndex] = useState(null)

  // State GPS
  const [coords, setCoords] = useState({ lat: null, lng: null })
  const [gpsStatus, setGpsStatus] = useState('Mencari lokasi...')

  // State Foto (Maksimal 10)
  const [files, setFiles] = useState([]) 
  const [isSubmitting, setIsSubmitting] = useState(false)

  // ==========================================
  // FITUR GPS REALTIME
  // ==========================================
  useEffect(() => {
    let watchId;
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
          setGpsStatus('Terkunci (Realtime)');
        },
        () => setGpsStatus('Gagal. Pastikan GPS & Izin aktif.'),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setGpsStatus('Geolocation tidak didukung.');
    }
    return () => { if (watchId) navigator.geolocation.clearWatch(watchId); };
  }, []);

  // ==========================================
  // HANDLERS
  // ==========================================
  const handleAreaChange = (e) => {
    const value = e.target.value;
    setServiceArea(value);
    setFilteredAreas(value === '' ? LIST_AREA : LIST_AREA.filter(a => a.toLowerCase().includes(value.toLowerCase())));
  };

  const handleAddPeserta = () => setPeserta([...peserta, { nik: '', telegram: '', divisi: '' }]);
  const handleRemovePeserta = (index) => setPeserta(peserta.filter((_, i) => i !== index));
  const handlePesertaChange = (index, field, value) => {
    const newPeserta = [...peserta];
    newPeserta[index][field] = value;
    setPeserta(newPeserta);
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.length + files.length > 10) {
      alert("Maksimal 10 foto ya sayang! ✨");
      return;
    }
    setFiles([...files, ...selectedFiles]);
  };

  const handleRemoveFile = (index) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  // ==========================================
  // SUBMIT LAPORAN (DENGAN KOMPRESI & PARALEL UPLOAD)
  // ==========================================
  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    
    try {
      const uploadPromises = files.map(async (file) => {
        const options = { maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true }
        const compressedFile = await imageCompression(file, options)
        const fileExt = compressedFile.name.split('.').pop()
        const fileName = `${Date.now()}-${Math.random()}.${fileExt}`
        
        const { error: uploadError } = await supabase.storage.from('eviden').upload(fileName, compressedFile)
        if (uploadError) throw uploadError
        
        const { data: { publicUrl } } = supabase.storage.from('eviden').getPublicUrl(fileName)
        return publicUrl
      })

      const uploadedUrls = await Promise.all(uploadPromises)

      const { error } = await supabase.from('laporan').insert([{
        service_area: serviceArea, 
        tematik: tematik, 
        lokasi: lokasi, 
        project: project, 
        tindakan: tindakan,
        temuan: temuan, // Mengirim data temuan
        latitude: coords.lat, 
        longitude: coords.lng, 
        foto_urls: uploadedUrls, 
        peserta: JSON.stringify(peserta)
      }])

      if (error) throw error
      
      alert("Laporan berhasil dikirim! Kerja bagus! 🌸")
      // Reset form
      setServiceArea(''); setTematik(''); setLokasi(''); setProject(''); setTindakan(''); setTemuan(''); setFiles([]);
      setPeserta([{ nik: '', telegram: '', divisi: '' }]);
    } catch (error) {
      alert("Gagal mengirim data: " + error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // ==========================================
  // STYLING (Girly & Professional)
  // ==========================================
  const inputStyle = {
    width: '100%', padding: '12px', marginTop: '5px', boxSizing: 'border-box', 
    borderRadius: '10px', border: '1px solid #d8b4fe', backgroundColor: '#fdf4ff', color: '#4c1d95',
    fontSize: '14px', outline: 'none'
  }
  
  const labelStyle = { fontSize: '13px', fontWeight: 'bold', color: '#7e22ce', marginBottom: '4px', display: 'block' }
  
  const cardStyle = { 
    border: '1px solid #e9d5ff', padding: '20px', borderRadius: '16px', 
    backgroundColor: '#ffffff', boxShadow: '0 4px 15px rgba(233, 213, 255, 0.4)', marginBottom: '20px' 
  }

  const sectionTitleStyle = { margin: '0 0 15px 0', fontSize: '16px', color: '#6b21a8', display: 'flex', alignItems: 'center', gap: '8px' }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #fdf4ff 0%, #eff6ff 100%)', padding: '20px 0' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto', fontFamily: '"Nunito", sans-serif', padding: '0 15px' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '25px' }}>
          <h1 style={{ margin: 0, color: '#9d174d', fontSize: '24px', fontWeight: '800', textShadow: '1px 1px 2px #fbcfe8' }}>✨ Rekap Turlap Harian ✨</h1>
          <p style={{ color: '#be185d', fontSize: '14px', marginTop: '5px' }}>Yuk isi laporanmu hari ini, cantik! 💖</p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
          
          {/* Identitas Petugas */}
          <div style={cardStyle}>
            <h3 style={sectionTitleStyle}>👩‍💼 Identitas Petugas</h3>
            <label style={labelStyle}>Service Area *</label>
            <div style={{ position: 'relative' }}>
              <input type="text" value={serviceArea} onChange={handleAreaChange} onFocus={() => setShowAreaList(true)} onBlur={() => setTimeout(() => setShowAreaList(false), 300)} required style={inputStyle} placeholder="Ketik atau pilih service area..." />
              {showAreaList && (
                <div style={{ position: 'absolute', top: '100%', left: '0', right: '0', backgroundColor: '#fff', border: '1px solid #d8b4fe', borderRadius: '10px', zIndex: 9999, maxHeight: '200px', overflowY: 'auto', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', marginTop: '5px' }}>
                  {filteredAreas.length > 0 ? filteredAreas.map((area, index) => (
                    <div key={index} onMouseDown={(e) => { e.preventDefault(); setServiceArea(area); setShowAreaList(false); }} style={{ padding: '12px', cursor: 'pointer', borderBottom: '1px solid #f3e8ff', color: '#4c1d95' }}>{area}</div>
                  )) : <div style={{ padding: '12px', color: '#888' }}>Area tidak ditemukan</div>}
                </div>
              )}
            </div>
          </div>

          {/* Lokasi & Waktu */}
          <div style={{...cardStyle, backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }}>
            <h3 style={{...sectionTitleStyle, color: '#166534'}}>📍 Lokasi & Waktu</h3>
            <div style={{ fontSize: '14px', color: '#14532d' }}>Status GPS: <strong style={{ color: gpsStatus.includes('Terkunci') ? '#15803d' : '#ea580c' }}>{gpsStatus}</strong></div>
            <p style={{ fontSize: '13px', color: '#166534', margin: '5px 0' }}>Lat: {coords.lat || '-'} | Lng: {coords.lng || '-'}</p>
            <p style={{ fontSize: '13px', color: '#166534', margin: 0 }}>🕒 {new Date().toLocaleString('id-ID')}</p>
          </div>

          {/* Detail Turlap */}
          <div style={cardStyle}>
            <h3 style={sectionTitleStyle}>📋 Detail Turlap</h3>
            
            {/* Tematik */}
            <div style={{ marginBottom: '15px' }}>
              <label style={labelStyle}>Tematik *</label>
              <div style={{ position: 'relative' }}>
                <input type="text" value={tematik} onChange={(e) => setTematik(e.target.value)} onFocus={() => setShowTematikList(true)} onBlur={() => setTimeout(() => setShowTematikList(false), 300)} required style={inputStyle} placeholder="-- Pilih Tematik --" />
                {showTematikList && (
                  <div style={{ position: 'absolute', top: '100%', left: '0', right: '0', backgroundColor: '#fff', border: '1px solid #d8b4fe', borderRadius: '10px', zIndex: 9999, maxHeight: '200px', overflowY: 'auto', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', marginTop: '5px' }}>
                    {LIST_TEMATIK.map((item, index) => (
                      <div key={index} onMouseDown={(e) => { e.preventDefault(); setTematik(item); setShowTematikList(false); }} style={{ padding: '12px', cursor: 'pointer', borderBottom: '1px solid #f3e8ff', color: '#4c1d95' }}>{item}</div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Peserta */}
            <div style={{ marginBottom: '15px' }}>
              <label style={labelStyle}>Peserta *</label>
              {peserta.map((p, index) => (
                <div key={index} style={{ border: '1px solid #e9d5ff', padding: '15px', borderRadius: '12px', marginTop: '10px', backgroundColor: '#faf5ff', position: 'relative' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                     <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#9333ea' }}>👤 Peserta {index + 1}</span>
                     {peserta.length > 1 && (
                       <button type="button" onClick={() => handleRemovePeserta(index)} style={{ backgroundColor: '#fecdd3', color: '#be123c', border: 'none', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>Hapus</button>
                     )}
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{...labelStyle, color: '#9333ea'}}>NIK</label>
                      <input type="text" value={p.nik} onChange={(e) => handlePesertaChange(index, 'nik', e.target.value)} style={{...inputStyle, backgroundColor: '#fff'}} placeholder="12345678" />
                    </div>
                    <div>
                      <label style={{...labelStyle, color: '#9333ea'}}>Username Telegram</label>
                      <input type="text" value={p.telegram} onChange={(e) => handlePesertaChange(index, 'telegram', e.target.value)} style={{...inputStyle, backgroundColor: '#fff'}} placeholder="@username" />
                    </div>
                  </div>

                  <div style={{ marginTop: '10px', position: 'relative' }}>
                    <label style={{...labelStyle, color: '#9333ea'}}>Bagian / Divisi</label>
                    <input type="text" value={p.divisi} onChange={(e) => handlePesertaChange(index, 'divisi', e.target.value)} onFocus={() => setActiveDivisiIndex(index)} onBlur={() => setTimeout(() => setActiveDivisiIndex(null), 300)} style={{...inputStyle, backgroundColor: '#fff'}} placeholder="Pilih Divisi..." />
                    {activeDivisiIndex === index && (
                      <div style={{ position: 'absolute', top: '100%', left: '0', right: '0', backgroundColor: '#fff', border: '1px solid #d8b4fe', borderRadius: '10px', zIndex: 9999, maxHeight: '150px', overflowY: 'auto', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', marginTop: '5px' }}>
                        {LIST_DIVISI.map((div, idx) => (
                          <div key={idx} onMouseDown={(e) => { e.preventDefault(); handlePesertaChange(index, 'divisi', div); setActiveDivisiIndex(null); }} style={{ padding: '12px', cursor: 'pointer', borderBottom: '1px solid #f3e8ff', color: '#4c1d95', fontSize: '13px' }}>{div}</div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <button type="button" onClick={handleAddPeserta} style={{ width: '100%', marginTop: '15px', padding: '12px', backgroundColor: '#f3e8ff', color: '#9333ea', border: '1px dashed #d8b4fe', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>
                + Tambah Peserta
              </button>
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={labelStyle}>Lokasi *</label>
              <textarea value={lokasi} onChange={(e) => setLokasi(e.target.value)} required style={{...inputStyle, height: '80px'}} placeholder="Masukkan alamat lokasi turlap..."></textarea>
            </div>
            
            <div style={{ marginBottom: '15px' }}>
              <label style={labelStyle}>Project / Tiket</label>
              <input type="text" value={project} onChange={(e) => setProject(e.target.value)} style={inputStyle} placeholder="Nama project / nomer tiket atau ketik saja angka 0 jika tidak ada notik" />
            </div>

            {/* Input Temuan Baru */}
            <div style={{ marginBottom: '15px' }}>
              <label style={labelStyle}>Temuan</label>
              <textarea value={temuan} onChange={(e) => setTemuan(e.target.value)} style={{...inputStyle, height: '80px'}} placeholder="- Temuan 1&#10;- Temuan 2..."></textarea>
            </div>
            
            <div>
              <label style={labelStyle}>Action to Be Taken</label>
              <textarea value={tindakan} onChange={(e) => setTindakan(e.target.value)} style={{...inputStyle, height: '80px'}} placeholder="- Action 1&#10;- Action 2&#10;- dst..."></textarea>
            </div>
          </div>

          {/* Upload Foto */}
          <div style={cardStyle}>
            <h3 style={sectionTitleStyle}>📸 Upload Foto Eviden (Maksimal 10)</h3>
            <input type="file" accept="image/*" multiple onChange={handleFileChange} style={{ display: 'block', width: '100%', padding: '12px', border: '2px dashed #d8b4fe', borderRadius: '10px', backgroundColor: '#fdf4ff', color: '#4c1d95', cursor: 'pointer' }} />
            
            {files.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: '10px', marginTop: '15px' }}>
                {files.map((f, i) => (
                  <div key={i} style={{ position: 'relative' }}>
                    <img src={URL.createObjectURL(f)} alt="preview" style={{ width: '100%', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #e9d5ff' }} />
                    <button type="button" onClick={() => handleRemoveFile(i)} style={{ position: 'absolute', top: '-5px', right: '-5px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>x</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tombol Submit */}
          <button type="submit" disabled={isSubmitting || !coords.lat} style={{ padding: '16px', background: (isSubmitting || !coords.lat) ? '#cbd5e1' : 'linear-gradient(90deg, #d946ef 0%, #8b5cf6 100%)', color: 'white', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: 'bold', cursor: (isSubmitting || !coords.lat) ? 'not-allowed' : 'pointer', boxShadow: '0 4px 15px rgba(139, 92, 246, 0.4)' }}>
            {!coords.lat ? '⏳ Menunggu GPS...' : (isSubmitting ? 'Mengirim... (Mohon tunggu)' : 'Kirim Laporan 💌')}
          </button>
        </form>
      </div>
    </div>
  )
}

export default App