/**
 * tracking-app.js
 * Logika Vue.js untuk tracking.html (Halaman Tracking Delivery Order)
 * Tugas Praktik 2 - Pemrograman Berbasis Web
 */

new Vue({
  el: '#app',
  data: {
    // List default untuk pilihan form
    upbjjList: ["Jakarta", "Surabaya", "Makassar", "Padang", "Denpasar"],
    
    // Jenis pengiriman ekspedisi
    pengirimanList: [
      { kode: "JNE-REG", nama: "JNE Regular (3-5 hari)" },
      { kode: "JNE-EXP", nama: "JNE Express (1-2 hari)" }
    ],
    
    // Paket bahan ajar beserta harganya
    paket: [
      { kode: "PAKET-UT-001", nama: "PAKET IPS Dasar", isi: ["EKMA4116","EKMA4115"], harga: 120000 },
      { kode: "PAKET-UT-002", nama: "PAKET IPA Dasar", isi: ["BIOL4201","FISIP4001"], harga: 140000 }
    ],
    
    // Data tracking DO utama (disimpan sebagai key-value pair)
    tracking: {},
    
    // State Tracking Aktif (DO yang sedang dilacak secara detail)
    activeDO: null,
    activeDONumber: '',
    
    // Query pencarian DO di halaman
    searchQuery: '',
    searchError: '',
    
    // State Modal & Form DO Baru
    isAddModalOpen: false,
    
    // Input data DO baru
    newDO: {
      nomorDO: '', // tergenerate otomatis
      nim: '',
      nama: '',
      ekspedisi: '',
      paket: '',
      tanggalKirim: '',
      total: 0
    },
    
    // Validasi Error Form
    errors: {},
    
    // Toast Notification State
    toast: {
      show: false,
      message: '',
      type: 'success' // success, error
    }
  },
  
  // Watchers
  watch: {
    // Watcher 1: Memantau pilihan paket pada form DO Baru
    // Ketika paket berubah, ambil harga dan perbarui total harga secara otomatis
    'newDO.paket'(newPaketKode) {
      if (newPaketKode) {
        const selectedPaket = this.paket.find(p => p.kode === newPaketKode);
        if (selectedPaket) {
          this.newDO.total = selectedPaket.harga;
        }
      } else {
        this.newDO.total = 0;
      }
    },
    
    // Watcher 2: Deep watcher untuk menyimpan data tracking ke localStorage saat terjadi perubahan
    tracking: {
      handler(newTrackingObj) {
        localStorage.setItem('sitta_tracking', JSON.stringify(newTrackingObj));
      },
      deep: true
    },
    
    // Watcher 3: Memantau input searchQuery untuk pencarian langsung (live search)
    // Jika kolom pencarian dikosongkan, reset tampilan pelacakan aktif
    searchQuery(newVal) {
      if (!newVal) {
        this.searchError = '';
        this.activeDO = null;
        this.activeDONumber = '';
      }
    }
  },
  
  // Computed Properties
  computed: {
    // Menghasilkan daftar seluruh DO untuk ditampilkan di tabel daftar utama
    trackingList() {
      return Object.keys(this.tracking).map(key => {
        return {
          nomorDO: key,
          ...this.tracking[key]
        };
      }).sort((a, b) => b.nomorDO.localeCompare(a.nomorDO)); // Urutkan DO terbaru di atas
    },
    
    // Detail isi paket terpilih pada form DO baru
    selectedPaketDetails() {
      if (!this.newDO.paket) return null;
      return this.paket.find(p => p.kode === this.newDO.paket);
    }
  },
  
  methods: {
    // Inisialisasi data dari localStorage atau dummy data
    initData() {
      const savedTracking = localStorage.getItem('sitta_tracking');
      if (savedTracking) {
        try {
          this.tracking = JSON.parse(savedTracking);
        } catch (e) {
          this.loadDefaultTracking();
        }
      } else {
        this.loadDefaultTracking();
      }
      
      // Load DO pertama secara default untuk memberikan tampilan visual awal
      const firstDO = Object.keys(this.tracking)[0];
      if (firstDO) {
        this.trackDO(firstDO);
      }
    },
    
    // Load Dummy Data awal
    loadDefaultTracking() {
      this.tracking = {
        "DO2025-0001": {
          nim: "053561396",
          nama: "Muhamad Deri Sahertian",
          status: "Dalam Perjalanan",
          ekspedisi: "JNE Regular (3-5 hari)",
          tanggalKirim: "2025-08-25",
          paket: "PAKET-UT-001",
          total: 120000,
          perjalanan: [
            { waktu: "2025-08-25 10:12:20", keterangan: "Penerimaan di Loket: UT Pusat. Diserahkan ke ekspedisi." },
            { waktu: "2025-08-25 14:07:56", keterangan: "Tiba di Hub Transit Jakarta Timur." },
            { waktu: "2025-08-26 08:44:01", keterangan: "Diteruskan ke Kantor Cabang UT Daerah." }
          ]
        }
      };
    },
    
    // Mendapatkan tanggal lokal sekarang format YYYY-MM-DD
    getLocalDateString() {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    },
    
    // Mendapatkan format waktu sekarang YYYY-MM-DD HH:MM:SS
    getCurrentDateTimeString() {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      const hh = String(today.getHours()).padStart(2, '0');
      const min = String(today.getMinutes()).padStart(2, '0');
      const sec = String(today.getSeconds()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd} ${hh}:${min}:${sec}`;
    },
    
    // Menghasilkan nomor DO otomatis berdasarkan sequence number
    generateDONumber() {
      const currentYear = new Date().getFullYear();
      const prefix = `DO${currentYear}-`;
      
      let maxSeq = 0;
      Object.keys(this.tracking).forEach(key => {
        // Cari DO dengan format DO[Tahun]-[Sequence]
        const regex = new RegExp(`^DO${currentYear}-(\\d+)$`);
        const match = key.match(regex);
        if (match) {
          const seq = parseInt(match[1]);
          if (seq > maxSeq) {
            maxSeq = seq;
          }
        }
      });
      
      const nextSeq = maxSeq + 1;
      const paddedSeq = String(nextSeq).padStart(4, '0'); // sequence 4 digit
      return `${prefix}${paddedSeq}`;
    },
    
    // Melacak DO tertentu berdasarkan nomor DO
    trackDO(doNumber) {
      this.searchError = '';
      const doc = this.tracking[doNumber];
      if (doc) {
        this.activeDO = doc;
        this.activeDONumber = doNumber;
        this.searchQuery = doNumber; // update input search
      } else {
        this.activeDO = null;
        this.activeDONumber = '';
        this.searchError = `Nomor DO "${doNumber}" tidak ditemukan.`;
        this.showToast('Nomor DO tidak ditemukan!', 'error');
      }
    },
    
    // Aksi tombol cari DO
    searchDO() {
      if (this.searchQuery && this.searchQuery.trim()) {
        this.trackDO(this.searchQuery.trim().toUpperCase());
      } else {
        this.searchError = 'Silakan masukkan nomor DO terlebih dahulu.';
      }
    },
    
    // Validasi Form DO Baru
    validateForm() {
      const errors = {};
      
      if (!this.newDO.nim || !this.newDO.nim.trim()) {
        errors.nim = "NIM mahasiswa wajib diisi.";
      } else if (!/^\d+$/.test(this.newDO.nim)) {
        errors.nim = "NIM harus berupa angka saja.";
      } else if (this.newDO.nim.length < 8 || this.newDO.nim.length > 15) {
        errors.nim = "NIM harus di antara 8 hingga 15 digit.";
      }
      
      if (!this.newDO.nama || !this.newDO.nama.trim()) {
        errors.nama = "Nama mahasiswa wajib diisi.";
      } else if (this.newDO.nama.trim().length < 3) {
        errors.nama = "Nama mahasiswa minimal 3 karakter.";
      }
      
      if (!this.newDO.ekspedisi) {
        errors.ekspedisi = "Jenis ekspedisi wajib dipilih.";
      }
      
      if (!this.newDO.paket) {
        errors.paket = "Paket bahan ajar wajib dipilih.";
      }
      
      if (!this.newDO.tanggalKirim) {
        errors.tanggalKirim = "Tanggal kirim wajib diisi.";
      }
      
      this.errors = errors;
      return Object.keys(errors).length === 0;
    },
    
    // Modals Control
    openAddModal() {
      this.errors = {};
      this.newDO = {
        nomorDO: this.generateDONumber(), // generate otomatis saat form dibuka
        nim: '',
        nama: '',
        ekspedisi: '',
        paket: '',
        tanggalKirim: this.getLocalDateString(), // default hari ini
        total: 0
      };
      this.isAddModalOpen = true;
    },
    
    closeAddModal() {
      this.isAddModalOpen = false;
    },
    
    // Kirim Data DO Baru
    submitDO() {
      if (this.validateForm()) {
        const doNum = this.newDO.nomorDO;
        
        // Simpan ke Object tracking
        // Gunakan $set untuk reaktivitas object property baru pada Vue
        this.$set(this.tracking, doNum, {
          nim: this.newDO.nim.trim(),
          nama: this.newDO.nama.trim(),
          status: "Penerimaan di Loket",
          ekspedisi: this.newDO.ekspedisi,
          tanggalKirim: this.newDO.tanggalKirim,
          paket: this.newDO.paket,
          total: Number(this.newDO.total),
          perjalanan: [
            {
              waktu: this.getCurrentDateTimeString(),
              keterangan: `Penerimaan di Loket: UT Pusat. Pengiriman disiapkan via ${this.newDO.ekspedisi}.`
            }
          ]
        });
        
        this.closeAddModal();
        this.trackDO(doNum); // Langsung tampilkan DO yang baru dibuat
        this.showToast(`Delivery Order ${doNum} berhasil ditambahkan!`, 'success');
      } else {
        this.showToast('Gagal memproses DO, silakan periksa kembali formulir.', 'error');
      }
    },
    
    // Tambah Status Perjalanan Baru pada DO Aktif (Opsional untuk interaktif)
    addTrackingStep(doNumber, keterangan) {
      if (!keterangan || !keterangan.trim()) return;
      
      const doc = this.tracking[doNumber];
      if (doc) {
        doc.perjalanan.push({
          waktu: this.getCurrentDateTimeString(),
          keterangan: keterangan.trim()
        });
        
        // Update status umum DO jika ada kata kunci tertentu
        if (keterangan.toLowerCase().includes('diterima') || keterangan.toLowerCase().includes('selesai')) {
          doc.status = 'Diterima';
        } else if (keterangan.toLowerCase().includes('transit') || keterangan.toLowerCase().includes('perjalanan')) {
          doc.status = 'Dalam Perjalanan';
        }
        
        this.showToast('Status perjalanan DO berhasil ditambahkan.', 'success');
      }
    },
    
    // Toast helper
    showToast(message, type = 'success') {
      this.toast.message = message;
      this.toast.type = type;
      this.toast.show = true;
      setTimeout(() => {
        this.toast.show = false;
      }, 3500);
    },
    
    // Helper format rupiah
    formatRupiah(number) {
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
      }).format(number);
    },
    
    // Mendapatkan nama paket berdasarkan kode
    getPaketNama(kodePaket) {
      const found = this.paket.find(p => p.kode === kodePaket);
      return found ? found.nama : kodePaket;
    }
  },
  
  // Mounted Hook
  mounted() {
    this.initData();
  }
});
