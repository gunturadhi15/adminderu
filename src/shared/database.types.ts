export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      admins: {
        Row: {
          user_id: string;
          nama: string;
          email: string;
          peran: 'owner' | 'staff';
          aktif: boolean;
          created_at: string;
        };
        Insert: {
          user_id: string;
          nama: string;
          email?: string;
          peran: 'owner' | 'staff';
          aktif?: boolean;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          nama?: string;
          email?: string;
          peran?: 'owner' | 'staff';
          aktif?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          nama: string;
          urutan: number;
          aktif: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          nama: string;
          urutan?: number;
          aktif?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          nama?: string;
          urutan?: number;
          aktif?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          nama: string;
          deskripsi: string;
          category_id: string;
          foto_url: string;
          harga_min: number;
          harga_maks: number;
          ukuran: Json;
          tersedia: boolean;
          tampil: boolean;
          unggulan: boolean;
          urutan: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nama: string;
          deskripsi?: string;
          category_id: string;
          foto_url?: string;
          harga_min: number;
          harga_maks: number;
          ukuran?: Json;
          tersedia?: boolean;
          tampil?: boolean;
          unggulan?: boolean;
          urutan?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          nama?: string;
          deskripsi?: string;
          category_id?: string;
          foto_url?: string;
          harga_min?: number;
          harga_maks?: number;
          ukuran?: Json;
          tersedia?: boolean;
          tampil?: boolean;
          unggulan?: boolean;
          urutan?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'products_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      product_pricing: {
        Row: {
          product_id: string;
          harga_dasar: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          product_id: string;
          harga_dasar: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          product_id?: string;
          harga_dasar?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_pricing_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: true;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      event_types: {
        Row: {
          id: string;
          nama: string;
          min_cup: number;
          catatan: string;
          aktif: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          nama: string;
          min_cup?: number;
          catatan?: string;
          aktif?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          nama?: string;
          min_cup?: number;
          catatan?: string;
          aktif?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      pricing_rules: {
        Row: {
          id: number;
          diskon_bertingkat: Json;
          biaya_tambahan: Json;
          pembulatan: number;
          created_at: string;
        };
        Insert: {
          id?: number;
          diskon_bertingkat?: Json;
          biaya_tambahan?: Json;
          pembulatan?: number;
          created_at?: string;
        };
        Update: {
          id?: number;
          diskon_bertingkat?: Json;
          biaya_tambahan?: Json;
          pembulatan?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      packages: {
        Row: {
          id: string;
          nama: string;
          deskripsi: string;
          item: Json;
          harga_paket: number;
          aktif: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          nama: string;
          deskripsi?: string;
          item?: Json;
          harga_paket: number;
          aktif?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          nama?: string;
          deskripsi?: string;
          item?: Json;
          harga_paket?: number;
          aktif?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      quotes: {
        Row: {
          id: string;
          nama: string;
          whatsapp: string;
          event_type_id: string | null;
          tanggal_acara: string | null;
          item: Json;
          budget: number | null;
          estimasi_min: number;
          estimasi_maks: number;
          catatan: string;
          status: 'baru' | 'dibalas' | 'deal' | 'batal';
          harga_final: number | null;
          catatan_internal: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nama: string;
          whatsapp?: string;
          event_type_id?: string | null;
          tanggal_acara?: string | null;
          item?: Json;
          budget?: number | null;
          estimasi_min?: number;
          estimasi_maks?: number;
          catatan?: string;
          status?: 'baru' | 'dibalas' | 'deal' | 'batal';
          harga_final?: number | null;
          catatan_internal?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          nama?: string;
          whatsapp?: string;
          event_type_id?: string | null;
          tanggal_acara?: string | null;
          item?: Json;
          budget?: number | null;
          estimasi_min?: number;
          estimasi_maks?: number;
          catatan?: string;
          status?: 'baru' | 'dibalas' | 'deal' | 'batal';
          harga_final?: number | null;
          catatan_internal?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          nama: string;
          whatsapp: string;
          item: Json;
          total: number;
          metode: 'whatsapp' | 'grabfood' | 'web';
          cara_terima: string;
          status: 'baru' | 'dikonfirmasi' | 'diproses' | 'siap' | 'selesai' | 'dibatalkan';
          status_bayar: 'belum_bayar' | 'menunggu_verifikasi' | 'lunas';
          bukti_bayar_path: string;
          catatan: string;
          riwayat_status: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nama: string;
          whatsapp?: string;
          item?: Json;
          total?: number;
          metode: 'whatsapp' | 'grabfood' | 'web';
          cara_terima?: string;
          status?: 'baru' | 'dikonfirmasi' | 'diproses' | 'siap' | 'selesai' | 'dibatalkan';
          status_bayar?: 'belum_bayar' | 'menunggu_verifikasi' | 'lunas';
          bukti_bayar_path?: string;
          catatan?: string;
          riwayat_status?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          nama?: string;
          whatsapp?: string;
          item?: Json;
          total?: number;
          metode?: 'whatsapp' | 'grabfood' | 'web';
          cara_terima?: string;
          status?: 'baru' | 'dikonfirmasi' | 'diproses' | 'siap' | 'selesai' | 'dibatalkan';
          status_bayar?: 'belum_bayar' | 'menunggu_verifikasi' | 'lunas';
          bukti_bayar_path?: string;
          catatan?: string;
          riwayat_status?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      store_settings: {
        Row: {
          id: number;
          nama: string;
          tagline: string;
          alamat: string;
          maps_url: string;
          jam_buka: string;
          jam_tutup: string;
          tutup_sementara: boolean;
          pesan_tutup_sementara: string;
          whatsapp: string;
          grabfood_name: string;
          grabfood_url: string;
          teks_sambutan: string;
          sosmed: Json;
          created_at: string;
        };
        Insert: {
          id?: number;
          nama: string;
          tagline?: string;
          alamat?: string;
          maps_url?: string;
          jam_buka?: string;
          jam_tutup?: string;
          tutup_sementara?: boolean;
          pesan_tutup_sementara?: string;
          whatsapp?: string;
          grabfood_name?: string;
          grabfood_url?: string;
          teks_sambutan?: string;
          sosmed?: Json;
          created_at?: string;
        };
        Update: {
          id?: number;
          nama?: string;
          tagline?: string;
          alamat?: string;
          maps_url?: string;
          jam_buka?: string;
          jam_tutup?: string;
          tutup_sementara?: boolean;
          pesan_tutup_sementara?: string;
          whatsapp?: string;
          grabfood_name?: string;
          grabfood_url?: string;
          teks_sambutan?: string;
          sosmed?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      banners: {
        Row: {
          id: string;
          gambar_url: string;
          judul: string;
          tautan: string;
          mulai: string | null;
          selesai: string | null;
          aktif: boolean;
          urutan: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          gambar_url: string;
          judul: string;
          tautan?: string;
          mulai?: string | null;
          selesai?: string | null;
          aktif?: boolean;
          urutan?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          gambar_url?: string;
          judul?: string;
          tautan?: string;
          mulai?: string | null;
          selesai?: string | null;
          aktif?: boolean;
          urutan?: number;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_owner: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      create_quote: {
        Args: {
          p_nama: string;
          p_whatsapp?: string;
          p_event_type_id?: string | null;
          p_tanggal_acara?: string | null;
          p_item?: Json;
          p_budget?: number | null;
          p_catatan?: string;
          p_honeypot?: string;
        };
        Returns: string;
      };
      create_order: {
        Args: {
          p_nama: string;
          p_whatsapp?: string;
          p_item?: Json;
          p_metode?: string;
          p_cara_terima?: string;
          p_catatan?: string;
          p_bukti_bayar_path?: string;
          p_honeypot?: string;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
