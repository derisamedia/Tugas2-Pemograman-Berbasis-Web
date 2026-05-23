/**
 * stok-app.js
 * Logika Vue.js untuk stok.html (Halaman Stok Bahan Ajar)
 * Tugas Praktik 2 - Pemrograman Berbasis Web
 * Muhamad Deri Sahertian
 */

new Vue({
  el: '#app',
  data: {
    // List default untuk pilihan filter dan input formulir
    upbjjList: ["Jakarta", "Surabaya", "Makassar", "Padang", "Denpasar"],
    kategoriList: ["MK Wajib", "MK Pilihan", "Praktikum", "Problem-Based"],

    // Data stok utama
    stok: [],

    // State Filter & Sort
    selectedUpbjj: '',
    selectedKategori: '',
    reorderOnly: false,
    sortBy: 'judul', // default sort berdasarkan judul
    sortOrder: 'asc', // default asc

    // State Form & Modals
    isAddModalOpen: false,
    isEditModalOpen: false,

    // Template data untuk menambah data baru
    newStok: {
      kode: '',
      judul: '',
      kategori: '',
      upbjj: '',
      lokasiRak: '',
      harga: 0,
      qty: 0,
      safety: 0,
      catatanHTML: ''
    },

    // Data untuk mengedit stok
    editStok: {
      kode: '',
      judul: '',
      kategori: '',
      upbjj: '',
      lokasiRak: '',
      harga: 0,
      qty: 0,
      safety: 0,
      catatanHTML: ''
    },

    // Index item yang sedang diedit
    editingIndex: -1,

    // Validasi Error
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
    // Watcher 1: Watcher untuk filter UT-Daerah
    // Jika filter UT-Daerah di-reset atau dikosongkan, reset filter Kategori Mata Kuliah
    selectedUpbjj(newVal) {
      if (!newVal) {
        this.selectedKategori = '';
      }
    },

    // Watcher 2: Deep watcher untuk menyimpan data stok ke localStorage ketika ada perubahan data
    stok: {
      handler(newStokList) {
        localStorage.setItem('sitta_stok', JSON.stringify(newStokList));
      },
      deep: true
    }
  },

  // Computed Properties (Cached & Re-evaluates only when reactive dependencies change)
  computed: {
    // Filter dan sort stok tanpa recompute berulang-ulang secara manual
    filteredStok() {
      let result = [...this.stok];

      // 1. Filter berdasarkan UT-Daerah (UPBJJ)
      if (this.selectedUpbjj) {
        result = result.filter(item => item.upbjj === this.selectedUpbjj);

        // 2. Filter berdasarkan Kategori Mata Kuliah (hanya aktif jika UT-Daerah terpilih - dependent filter)
        if (this.selectedKategori) {
          result = result.filter(item => item.kategori === this.selectedKategori);
        }
      }

      // 3. Filter stok kritis / butuh re-order (qty < safety stock OR qty === 0)
      if (this.reorderOnly) {
        result = result.filter(item => item.qty < item.safety || item.qty === 0);
      }

      // 4. Sorting berdasarkan pilihan (judul, qty, harga)
      result.sort((a, b) => {
        let valA = a[this.sortBy];
        let valB = b[this.sortBy];

        // Handling string comparison case-insensitive
        if (typeof valA === 'string') {
          valA = valA.toLowerCase();
          valB = valB.toLowerCase();
        }

        if (valA < valB) return this.sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return this.sortOrder === 'asc' ? 1 : -1;
        return 0;
      });

      return result;
    }
  },

  methods: {
    // Inisialisasi data dari localStorage atau dummy data bawaan
    initData() {
      const savedStok = localStorage.getItem('sitta_stok');
      if (savedStok) {
        try {
          this.stok = JSON.parse(savedStok);
        } catch (e) {
          this.loadDefaultStok();
        }
      } else {
        this.loadDefaultStok();
      }
    },

    // Load Dummy Data awal jika localStorage kosong
    loadDefaultStok() {
      this.stok = [
        {
          kode: "EKMA4116",
          judul: "Pengantar Manajemen",
          kategori: "MK Wajib",
          upbjj: "Jakarta",
          lokasiRak: "R1-A3",
          harga: 65000,
          qty: 28,
          safety: 20,
          catatanHTML: "<em>Edisi 2024, cetak ulang</em>"
        },
        {
          kode: "EKMA4115",
          judul: "Pengantar Akuntansi",
          kategori: "MK Wajib",
          upbjj: "Jakarta",
          lokasiRak: "R1-A4",
          harga: 60000,
          qty: 7,
          safety: 15,
          catatanHTML: "<strong>Cover baru</strong>"
        },
        {
          kode: "BIOL4201",
          judul: "Biologi Umum (Praktikum)",
          kategori: "Praktikum",
          upbjj: "Surabaya",
          lokasiRak: "R3-B2",
          harga: 80000,
          qty: 12,
          safety: 10,
          catatanHTML: "Butuh <u>pendingin</u> untuk kit basah"
        },
        {
          kode: "FISIP4001",
          judul: "Dasar-Dasar Sosiologi",
          kategori: "MK Pilihan",
          upbjj: "Makassar",
          lokasiRak: "R2-C1",
          harga: 55000,
          qty: 2,
          safety: 8,
          catatanHTML: "Stok <i>menipis</i>, prioritaskan reorder"
        }
      ];
    },

    // Mendapatkan label dan kelas status stok
    getStockStatus(item) {
      if (item.qty === 0) {
        return { label: 'Kosong', class: 'status-danger', icon: 'bx-error-circle' };
      } else if (item.qty < item.safety) {
        return { label: 'Menipis', class: 'status-warning', icon: 'bx-error' };
      } else {
        return { label: 'Aman', class: 'status-success', icon: 'bx-check-circle' };
      }
    },

    // Reset semua filter pencarian ke kondisi semula
    resetFilters() {
      this.selectedUpbjj = '';
      this.selectedKategori = '';
      this.reorderOnly = false;
      this.sortBy = 'judul';
      this.sortOrder = 'asc';
      this.showToast('Filter berhasil di-reset.', 'success');
    },

    // Toggle pengurutan kolom tabel (ascending / descending)
    toggleSort(field) {
      if (this.sortBy === field) {
        this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
      } else {
        this.sortBy = field;
        this.sortOrder = 'asc';
      }
    },

    // Validasi input form
    validateForm(data, isEdit = false) {
      const errors = {};

      if (!data.kode || !data.kode.trim()) {
        errors.kode = "Kode Mata Kuliah wajib diisi.";
      } else if (!isEdit) {
        // Validasi kode mata kuliah unik saat menambahkan baru
        const isExists = this.stok.some(item => item.kode.toLowerCase() === data.kode.trim().toLowerCase());
        if (isExists) {
          errors.kode = "Kode Mata Kuliah sudah ada dalam stok.";
        }
      }

      if (!data.judul || !data.judul.trim()) {
        errors.judul = "Nama Mata Kuliah/Judul wajib diisi.";
      }

      if (!data.kategori) {
        errors.kategori = "Kategori Mata Kuliah wajib dipilih.";
      }

      if (!data.upbjj) {
        errors.upbjj = "UT-Daerah wajib dipilih.";
      }

      if (!data.lokasiRak || !data.lokasiRak.trim()) {
        errors.lokasiRak = "Lokasi rak penyimpanan wajib diisi.";
      }

      if (data.harga === undefined || data.harga === null || data.harga === '') {
        errors.harga = "Harga wajib diisi.";
      } else if (isNaN(data.harga) || Number(data.harga) < 0) {
        errors.harga = "Harga harus berupa angka positif.";
      }

      if (data.qty === undefined || data.qty === null || data.qty === '') {
        errors.qty = "Jumlah stok wajib diisi.";
      } else if (isNaN(data.qty) || Number(data.qty) < 0) {
        errors.qty = "Jumlah stok harus berupa angka positif.";
      }

      if (data.safety === undefined || data.safety === null || data.safety === '') {
        errors.safety = "Jumlah safety stock wajib diisi.";
      } else if (isNaN(data.safety) || Number(data.safety) < 0) {
        errors.safety = "Safety stock harus berupa angka positif.";
      }

      this.errors = errors;
      return Object.keys(errors).length === 0;
    },

    // Modals Control
    openAddModal() {
      this.errors = {};
      this.newStok = {
        kode: '',
        judul: '',
        kategori: '',
        upbjj: '',
        lokasiRak: '',
        harga: 0,
        qty: 0,
        safety: 0,
        catatanHTML: ''
      };
      this.isAddModalOpen = true;
    },

    closeAddModal() {
      this.isAddModalOpen = false;
    },

    openEditModal(item) {
      this.errors = {};
      this.editStok = { ...item };
      this.editingIndex = this.stok.findIndex(i => i.kode === item.kode);
      this.isEditModalOpen = true;
    },

    closeEditModal() {
      this.isEditModalOpen = false;
    },

    // Aksi Tambah Stok Baru
    submitAddStok() {
      if (this.validateForm(this.newStok)) {
        // Format inputan
        const record = {
          kode: this.newStok.kode.trim().toUpperCase(),
          judul: this.newStok.judul.trim(),
          kategori: this.newStok.kategori,
          upbjj: this.newStok.upbjj,
          lokasiRak: this.newStok.lokasiRak.trim().toUpperCase(),
          harga: Number(this.newStok.harga),
          qty: Number(this.newStok.qty),
          safety: Number(this.newStok.safety),
          catatanHTML: this.newStok.catatanHTML.trim() || '<em>Tidak ada catatan</em>'
        };

        this.stok.push(record);
        this.closeAddModal();
        this.showToast(`Bahan ajar ${record.judul} berhasil ditambahkan!`, 'success');
      } else {
        this.showToast('Gagal menambahkan data, silakan cek formulir kembali.', 'error');
      }
    },

    // Aksi Update / Edit Stok
    submitEditStok() {
      if (this.validateForm(this.editStok, true)) {
        if (this.editingIndex !== -1) {
          const record = {
            kode: this.editStok.kode.trim().toUpperCase(),
            judul: this.editStok.judul.trim(),
            kategori: this.editStok.kategori,
            upbjj: this.editStok.upbjj,
            lokasiRak: this.editStok.lokasiRak.trim().toUpperCase(),
            harga: Number(this.editStok.harga),
            qty: Number(this.editStok.qty),
            safety: Number(this.editStok.safety),
            catatanHTML: this.editStok.catatanHTML.trim() || '<em>Tidak ada catatan</em>'
          };

          // Re-render update pada index
          this.$set(this.stok, this.editingIndex, record);
          this.closeEditModal();
          this.showToast(`Stok ${record.judul} berhasil diperbarui!`, 'success');
        }
      } else {
        this.showToast('Gagal memperbarui data, silakan cek formulir kembali.', 'error');
      }
    },

    // Aksi Hapus Stok
    deleteStok(kode) {
      if (confirm('Apakah Anda yakin ingin menghapus data bahan ajar ini dari stok?')) {
        const index = this.stok.findIndex(item => item.kode === kode);
        if (index !== -1) {
          const judul = this.stok[index].judul;
          this.stok.splice(index, 1);
          this.showToast(`Data ${judul} berhasil dihapus.`, 'success');
        }
      }
    },

    // Toast Notification helper
    showToast(message, type = 'success') {
      this.toast.message = message;
      this.toast.type = type;
      this.toast.show = true;

      // Sembunyikan setelah 3.5 detik
      setTimeout(() => {
        this.toast.show = false;
      }, 3500);
    },

    // Format mata uang rupiah
    formatRupiah(number) {
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
      }).format(number);
    }
  },

  // Mounted Lifecycle Hook
  mounted() {
    this.initData();
  }
});
