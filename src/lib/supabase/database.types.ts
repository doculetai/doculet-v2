export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      application_notes: {
        Row: {
          application_id: string
          author_id: string
          author_name: string | null
          content: string
          created_at: string
          id: string
          is_internal: boolean
          note_type: string
          updated_at: string
        }
        Insert: {
          application_id: string
          author_id: string
          author_name?: string | null
          content: string
          created_at?: string
          id?: string
          is_internal?: boolean
          note_type?: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          author_id?: string
          author_name?: string | null
          content?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          note_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_notes_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          application_fee_paid: boolean
          application_fee_transaction_id: string | null
          application_number: string | null
          created_at: string
          deadline: string | null
          decision_by: string | null
          decision_date: string | null
          decision_notes: string | null
          funds_verification_id: string | null
          id: string
          offer_accepted_at: string | null
          offer_expires_at: string | null
          offer_letter_document_id: string | null
          program_id: string
          proof_of_funds_status: string | null
          rejection_reasons: string[] | null
          sponsor_attestation_id: string | null
          sponsor_attestation_status: string | null
          status: string
          student_id: string
          submitted_at: string | null
          submitted_documents: string[] | null
          university_id: string
          updated_at: string
          verified_funds_kobo: number | null
          version: number
        }
        Insert: {
          application_fee_paid?: boolean
          application_fee_transaction_id?: string | null
          application_number?: string | null
          created_at?: string
          deadline?: string | null
          decision_by?: string | null
          decision_date?: string | null
          decision_notes?: string | null
          funds_verification_id?: string | null
          id?: string
          offer_accepted_at?: string | null
          offer_expires_at?: string | null
          offer_letter_document_id?: string | null
          program_id: string
          proof_of_funds_status?: string | null
          rejection_reasons?: string[] | null
          sponsor_attestation_id?: string | null
          sponsor_attestation_status?: string | null
          status?: string
          student_id: string
          submitted_at?: string | null
          submitted_documents?: string[] | null
          university_id: string
          updated_at?: string
          verified_funds_kobo?: number | null
          version?: number
        }
        Update: {
          application_fee_paid?: boolean
          application_fee_transaction_id?: string | null
          application_number?: string | null
          created_at?: string
          deadline?: string | null
          decision_by?: string | null
          decision_date?: string | null
          decision_notes?: string | null
          funds_verification_id?: string | null
          id?: string
          offer_accepted_at?: string | null
          offer_expires_at?: string | null
          offer_letter_document_id?: string | null
          program_id?: string
          proof_of_funds_status?: string | null
          rejection_reasons?: string[] | null
          sponsor_attestation_id?: string | null
          sponsor_attestation_status?: string | null
          status?: string
          student_id?: string
          submitted_at?: string | null
          submitted_documents?: string[] | null
          university_id?: string
          updated_at?: string
          verified_funds_kobo?: number | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "applications_decision_by_fkey"
            columns: ["decision_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_funds_verification_id_fkey"
            columns: ["funds_verification_id"]
            isOneToOne: false
            referencedRelation: "verifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_offer_letter_document_id_fkey"
            columns: ["offer_letter_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_sponsor_attestation_id_fkey"
            columns: ["sponsor_attestation_id"]
            isOneToOne: false
            referencedRelation: "attestations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attestations: {
        Row: {
          amount_attested_kobo: number | null
          attestation_type: string
          created_at: string
          expires_at: string | null
          id: string
          ip_address: unknown
          rejection_reason: string | null
          signature_hash: string | null
          signed_at: string | null
          sponsor_id: string
          sponsorship_id: string
          statement: string
          status: string
          student_id: string
          supporting_documents: string[] | null
          target_id: string | null
          target_type: string | null
          updated_at: string
          user_agent: string | null
          verified_at: string | null
          verified_by: string | null
          version: number
        }
        Insert: {
          amount_attested_kobo?: number | null
          attestation_type: string
          created_at?: string
          expires_at?: string | null
          id?: string
          ip_address?: unknown
          rejection_reason?: string | null
          signature_hash?: string | null
          signed_at?: string | null
          sponsor_id: string
          sponsorship_id: string
          statement: string
          status?: string
          student_id: string
          supporting_documents?: string[] | null
          target_id?: string | null
          target_type?: string | null
          updated_at?: string
          user_agent?: string | null
          verified_at?: string | null
          verified_by?: string | null
          version?: number
        }
        Update: {
          amount_attested_kobo?: number | null
          attestation_type?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          ip_address?: unknown
          rejection_reason?: string | null
          signature_hash?: string | null
          signed_at?: string | null
          sponsor_id?: string
          sponsorship_id?: string
          statement?: string
          status?: string
          student_id?: string
          supporting_documents?: string[] | null
          target_id?: string | null
          target_type?: string | null
          updated_at?: string
          user_agent?: string | null
          verified_at?: string | null
          verified_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "attestations_sponsor_id_fkey"
            columns: ["sponsor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attestations_sponsorship_id_fkey"
            columns: ["sponsorship_id"]
            isOneToOne: false
            referencedRelation: "sponsorships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attestations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attestations_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          actor_ip: unknown
          actor_type: string
          actor_user_agent: string | null
          changed_fields: string[] | null
          created_at: string
          description: string | null
          id: string
          metadata: Json | null
          new_state: Json | null
          previous_state: Json | null
          reason: string | null
          request_id: string | null
          resource_id: string | null
          resource_name: string | null
          resource_type: string
          session_id: string | null
          severity: string
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          actor_ip?: unknown
          actor_type: string
          actor_user_agent?: string | null
          changed_fields?: string[] | null
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          new_state?: Json | null
          previous_state?: Json | null
          reason?: string | null
          request_id?: string | null
          resource_id?: string | null
          resource_name?: string | null
          resource_type: string
          session_id?: string | null
          severity?: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          actor_ip?: unknown
          actor_type?: string
          actor_user_agent?: string | null
          changed_fields?: string[] | null
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          new_state?: Json | null
          previous_state?: Json | null
          reason?: string | null
          request_id?: string | null
          resource_id?: string | null
          resource_name?: string | null
          resource_type?: string
          session_id?: string | null
          severity?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_accounts: {
        Row: {
          access_token_encrypted: string | null
          account_name: string
          account_number_hash: string
          account_number_last4: string
          account_type: string | null
          balance_updated_at: string | null
          bank_code: string | null
          bank_name: string
          cached_balance_kobo: number | null
          consecutive_failures: number
          created_at: string
          currency: string
          id: string
          last_sync_at: string | null
          mono_account_id: string | null
          mono_code: string | null
          next_sync_at: string | null
          ownership_match_score: number | null
          ownership_verified: boolean
          ownership_verified_at: string | null
          status: string
          sync_error: string | null
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          access_token_encrypted?: string | null
          account_name: string
          account_number_hash: string
          account_number_last4: string
          account_type?: string | null
          balance_updated_at?: string | null
          bank_code?: string | null
          bank_name: string
          cached_balance_kobo?: number | null
          consecutive_failures?: number
          created_at?: string
          currency?: string
          id?: string
          last_sync_at?: string | null
          mono_account_id?: string | null
          mono_code?: string | null
          next_sync_at?: string | null
          ownership_match_score?: number | null
          ownership_verified?: boolean
          ownership_verified_at?: string | null
          status?: string
          sync_error?: string | null
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          access_token_encrypted?: string | null
          account_name?: string
          account_number_hash?: string
          account_number_last4?: string
          account_type?: string | null
          balance_updated_at?: string | null
          bank_code?: string | null
          bank_name?: string
          cached_balance_kobo?: number | null
          consecutive_failures?: number
          created_at?: string
          currency?: string
          id?: string
          last_sync_at?: string | null
          mono_account_id?: string | null
          mono_code?: string | null
          next_sync_at?: string | null
          ownership_match_score?: number | null
          ownership_verified?: boolean
          ownership_verified_at?: string | null
          status?: string
          sync_error?: string | null
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "bank_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_statements: {
        Row: {
          analysis_result: Json | null
          analysis_status: string | null
          average_balance_kobo: number | null
          bank_account_id: string
          closing_balance_kobo: number
          created_at: string
          document_id: string | null
          fetched_at: string
          health_score: number | null
          id: string
          mono_statement_id: string | null
          opening_balance_kobo: number
          period_end: string
          period_label: string | null
          period_start: string
          raw_data: Json | null
          red_flags: Json | null
          source: string
          total_credits_kobo: number
          total_debits_kobo: number
          transaction_count: number
          user_id: string
        }
        Insert: {
          analysis_result?: Json | null
          analysis_status?: string | null
          average_balance_kobo?: number | null
          bank_account_id: string
          closing_balance_kobo: number
          created_at?: string
          document_id?: string | null
          fetched_at?: string
          health_score?: number | null
          id?: string
          mono_statement_id?: string | null
          opening_balance_kobo: number
          period_end: string
          period_label?: string | null
          period_start: string
          raw_data?: Json | null
          red_flags?: Json | null
          source?: string
          total_credits_kobo?: number
          total_debits_kobo?: number
          transaction_count?: number
          user_id: string
        }
        Update: {
          analysis_result?: Json | null
          analysis_status?: string | null
          average_balance_kobo?: number | null
          bank_account_id?: string
          closing_balance_kobo?: number
          created_at?: string
          document_id?: string | null
          fetched_at?: string
          health_score?: number | null
          id?: string
          mono_statement_id?: string | null
          opening_balance_kobo?: number
          period_end?: string
          period_label?: string | null
          period_start?: string
          raw_data?: Json | null
          red_flags?: Json | null
          source?: string
          total_credits_kobo?: number
          total_debits_kobo?: number
          transaction_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_statements_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_statements_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_statements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_packages: {
        Row: {
          id: string
          name: string
          credits: number
          price_kobo: number
          features: string[]
          is_active: boolean
          bulk_discount_percentage: number
          promotional_price_kobo: number | null
          promotional_expires_at: string | null
          version: number
          created_at: string
          updated_at: string
          created_by: string | null
          updated_by: string | null
        }
        Insert: {
          id?: string
          name: string
          credits: number
          price_kobo: number
          features?: string[]
          is_active?: boolean
          bulk_discount_percentage?: number
          promotional_price_kobo?: number | null
          promotional_expires_at?: string | null
          version?: number
          created_at?: string
          updated_at?: string
          created_by?: string | null
          updated_by?: string | null
        }
        Update: {
          id?: string
          name?: string
          credits?: number
          price_kobo?: number
          features?: string[]
          is_active?: boolean
          bulk_discount_percentage?: number
          promotional_price_kobo?: number | null
          promotional_expires_at?: string | null
          version?: number
          created_at?: string
          updated_at?: string
          created_by?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      credit_reservations: {
        Row: {
          amount_kobo: number
          cancellation_reason: string | null
          cancelled_at: string | null
          completed_at: string | null
          created_at: string
          expires_at: string
          id: string
          operation_type: string
          reason: string
          reference_id: string | null
          status: string
          wallet_id: string
        }
        Insert: {
          amount_kobo: number
          cancellation_reason?: string | null
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          operation_type: string
          reason: string
          reference_id?: string | null
          status?: string
          wallet_id: string
        }
        Update: {
          amount_kobo?: number
          cancellation_reason?: string | null
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          operation_type?: string
          reason?: string
          reference_id?: string | null
          status?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_reservations_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      credits: {
        Row: {
          id: string
          user_id: string
          amount_kobo: number
          source: string
          status: string
          expires_at: string | null
          purchased_at: string
          activated_at: string | null
          consumed_at: string | null
          expired_at: string | null
          package_id: string | null
          version: number
          created_at: string
          updated_at: string
          created_by: string | null
          updated_by: string | null
        }
        Insert: {
          id: string
          user_id: string
          amount_kobo: number
          source: string
          status?: string
          expires_at?: string | null
          purchased_at?: string
          activated_at?: string | null
          consumed_at?: string | null
          expired_at?: string | null
          package_id?: string | null
          version?: number
          created_at?: string
          updated_at?: string
          created_by?: string | null
          updated_by?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          amount_kobo?: number
          source?: string
          status?: string
          expires_at?: string | null
          purchased_at?: string
          activated_at?: string | null
          consumed_at?: string | null
          expired_at?: string | null
          package_id?: string | null
          version?: number
          created_at?: string
          updated_at?: string
          created_by?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credits_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "credit_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      document_extracted_data: {
        Row: {
          ai_model: string | null
          confidence: number
          confidence_level: string
          created_at: string
          detected_issues: Json | null
          document_id: string
          extraction_method: string
          fields: Json
          has_high_severity_issues: boolean | null
          id: string
          primary_amount_kobo: number | null
          primary_currency: string | null
          processing_time_ms: number | null
          raw_response: Json | null
          version_id: string
        }
        Insert: {
          ai_model?: string | null
          confidence: number
          confidence_level: string
          created_at?: string
          detected_issues?: Json | null
          document_id: string
          extraction_method?: string
          fields?: Json
          has_high_severity_issues?: boolean | null
          id?: string
          primary_amount_kobo?: number | null
          primary_currency?: string | null
          processing_time_ms?: number | null
          raw_response?: Json | null
          version_id: string
        }
        Update: {
          ai_model?: string | null
          confidence?: number
          confidence_level?: string
          created_at?: string
          detected_issues?: Json | null
          document_id?: string
          extraction_method?: string
          fields?: Json
          has_high_severity_issues?: boolean | null
          id?: string
          primary_amount_kobo?: number | null
          primary_currency?: string | null
          processing_time_ms?: number | null
          raw_response?: Json | null
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_extracted_data_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_extracted_data_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "document_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      document_versions: {
        Row: {
          created_at: string
          document_id: string
          file_hash: string
          file_name: string
          file_size_bytes: number
          id: string
          is_current_version: boolean
          mime_type: string
          notes: string | null
          reason: string | null
          storage_key: string
          uploaded_at: string
          uploaded_by: string
          version_number: number
        }
        Insert: {
          created_at?: string
          document_id: string
          file_hash: string
          file_name: string
          file_size_bytes: number
          id?: string
          is_current_version?: boolean
          mime_type: string
          notes?: string | null
          reason?: string | null
          storage_key: string
          uploaded_at?: string
          uploaded_by: string
          version_number: number
        }
        Update: {
          created_at?: string
          document_id?: string
          file_hash?: string
          file_name?: string
          file_size_bytes?: number
          id?: string
          is_current_version?: boolean
          mime_type?: string
          notes?: string | null
          reason?: string | null
          storage_key?: string
          uploaded_at?: string
          uploaded_by?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_versions_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          certificate_id: string | null
          created_at: string
          created_by: string | null
          current_version_id: string | null
          description: string | null
          document_type: string
          id: string
          name: string | null
          status: string
          updated_at: string
          updated_by: string | null
          user_id: string
          verification_id: string | null
          version: number
        }
        Insert: {
          certificate_id?: string | null
          created_at?: string
          created_by?: string | null
          current_version_id?: string | null
          description?: string | null
          document_type: string
          id?: string
          name?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
          verification_id?: string | null
          version?: number
        }
        Update: {
          certificate_id?: string | null
          created_at?: string
          created_by?: string | null
          current_version_id?: string | null
          description?: string | null
          document_type?: string
          id?: string
          name?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
          verification_id?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "documents_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_documents_current_version"
            columns: ["current_version_id"]
            isOneToOne: false
            referencedRelation: "document_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_events: {
        Row: {
          aggregate_id: string
          aggregate_type: string
          causation_id: string | null
          correlation_id: string | null
          event_id: string
          event_type: string
          id: string
          occurred_at: string
          payload: Json
          stored_at: string
          version: number
        }
        Insert: {
          aggregate_id: string
          aggregate_type: string
          causation_id?: string | null
          correlation_id?: string | null
          event_id: string
          event_type: string
          id?: string
          occurred_at: string
          payload?: Json
          stored_at?: string
          version?: number
        }
        Update: {
          aggregate_id?: string
          aggregate_type?: string
          causation_id?: string | null
          correlation_id?: string | null
          event_id?: string
          event_type?: string
          id?: string
          occurred_at?: string
          payload?: Json
          stored_at?: string
          version?: number
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          academic_year: string
          actual_end_date: string | null
          actual_start_date: string | null
          application_id: string
          created_at: string
          deferral_reason: string | null
          deferred: boolean
          deferred_until: string | null
          enrollment_date: string | null
          enrollment_number: string | null
          expected_end_date: string | null
          expected_start_date: string | null
          fees_outstanding_kobo: number | null
          fees_paid_kobo: number
          id: string
          program_id: string
          semester: string
          status: string
          student_id: string
          study_mode: string
          tuition_fee_kobo: number | null
          university_id: string
          updated_at: string
          version: number
        }
        Insert: {
          academic_year: string
          actual_end_date?: string | null
          actual_start_date?: string | null
          application_id: string
          created_at?: string
          deferral_reason?: string | null
          deferred?: boolean
          deferred_until?: string | null
          enrollment_date?: string | null
          enrollment_number?: string | null
          expected_end_date?: string | null
          expected_start_date?: string | null
          fees_outstanding_kobo?: number | null
          fees_paid_kobo?: number
          id?: string
          program_id: string
          semester: string
          status?: string
          student_id: string
          study_mode: string
          tuition_fee_kobo?: number | null
          university_id: string
          updated_at?: string
          version?: number
        }
        Update: {
          academic_year?: string
          actual_end_date?: string | null
          actual_start_date?: string | null
          application_id?: string
          created_at?: string
          deferral_reason?: string | null
          deferred?: boolean
          deferred_until?: string | null
          enrollment_date?: string | null
          enrollment_number?: string | null
          expected_end_date?: string | null
          expected_start_date?: string | null
          fees_outstanding_kobo?: number | null
          fees_paid_kobo?: number
          id?: string
          program_id?: string
          semester?: string
          status?: string
          student_id?: string
          study_mode?: string
          tuition_fee_kobo?: number | null
          university_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fraud_signals: {
        Row: {
          confidence: number | null
          created_at: string
          description: string
          evidence: Json | null
          id: string
          resolution: string | null
          reviewed: boolean
          reviewed_at: string | null
          reviewed_by: string | null
          severity: string
          signal_type: string
          source: string | null
          verification_id: string
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          description: string
          evidence?: Json | null
          id?: string
          resolution?: string | null
          reviewed?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity: string
          signal_type: string
          source?: string | null
          verification_id: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          description?: string
          evidence?: Json | null
          id?: string
          resolution?: string | null
          reviewed?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string
          signal_type?: string
          source?: string | null
          verification_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fraud_signals_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fraud_signals_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      identity_verifications: {
        Row: {
          created_at: string
          expires_at: string | null
          failure_code: string | null
          failure_reason: string | null
          id: string
          id_number_hash: string
          id_number_last4: string | null
          match_score: number | null
          provider: string
          provider_reference: string | null
          provider_response: Json | null
          retry_count: number
          status: string
          updated_at: string
          user_id: string
          verification_type: string
          verified_at: string | null
          verified_data: Json | null
          version: number
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          failure_code?: string | null
          failure_reason?: string | null
          id?: string
          id_number_hash: string
          id_number_last4?: string | null
          match_score?: number | null
          provider?: string
          provider_reference?: string | null
          provider_response?: Json | null
          retry_count?: number
          status?: string
          updated_at?: string
          user_id: string
          verification_type: string
          verified_at?: string | null
          verified_data?: Json | null
          version?: number
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          failure_code?: string | null
          failure_reason?: string | null
          id?: string
          id_number_hash?: string
          id_number_last4?: string | null
          match_score?: number | null
          provider?: string
          provider_reference?: string | null
          provider_response?: Json | null
          retry_count?: number
          status?: string
          updated_at?: string
          user_id?: string
          verification_type?: string
          verified_at?: string | null
          verified_data?: Json | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "identity_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_label: string | null
          action_url: string | null
          body: string
          category: string
          created_at: string
          delivered_at: string | null
          failed_at: string | null
          failure_reason: string | null
          html_body: string | null
          id: string
          metadata: Json | null
          next_retry_at: string | null
          notification_type: string
          priority: string
          provider: string | null
          provider_message_id: string | null
          read: boolean
          read_at: string | null
          recipient_email: string | null
          recipient_phone: string | null
          retry_count: number
          sent_at: string | null
          status: string
          subject: string | null
          template_id: string | null
          title: string
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          action_label?: string | null
          action_url?: string | null
          body: string
          category: string
          created_at?: string
          delivered_at?: string | null
          failed_at?: string | null
          failure_reason?: string | null
          html_body?: string | null
          id?: string
          metadata?: Json | null
          next_retry_at?: string | null
          notification_type: string
          priority?: string
          provider?: string | null
          provider_message_id?: string | null
          read?: boolean
          read_at?: string | null
          recipient_email?: string | null
          recipient_phone?: string | null
          retry_count?: number
          sent_at?: string | null
          status?: string
          subject?: string | null
          template_id?: string | null
          title: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          action_label?: string | null
          action_url?: string | null
          body?: string
          category?: string
          created_at?: string
          delivered_at?: string | null
          failed_at?: string | null
          failure_reason?: string | null
          html_body?: string | null
          id?: string
          metadata?: Json | null
          next_retry_at?: string | null
          notification_type?: string
          priority?: string
          provider?: string | null
          provider_message_id?: string | null
          read?: boolean
          read_at?: string | null
          recipient_email?: string | null
          recipient_phone?: string | null
          retry_count?: number
          sent_at?: string | null
          status?: string
          subject?: string | null
          template_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: Json | null
          avatar: string | null
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          deleted_at: string | null
          deletion_reason: string | null
          email: string
          first_name: string | null
          id: string
          language: string | null
          last_login_at: string | null
          last_name: string | null
          nationality: string | null
          onboarding: Json
          phone: string | null
          preferences: Json
          role: string
          sponsor_data: Json | null
          status: string
          student_data: Json | null
          suspended_until: string | null
          suspension_reason: string | null
          timezone: string | null
          university_data: Json | null
          updated_at: string
          updated_by: string | null
          version: number
        }
        Insert: {
          address?: Json | null
          avatar?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          deleted_at?: string | null
          deletion_reason?: string | null
          email: string
          first_name?: string | null
          id?: string
          language?: string | null
          last_login_at?: string | null
          last_name?: string | null
          nationality?: string | null
          onboarding?: Json
          phone?: string | null
          preferences?: Json
          role: string
          sponsor_data?: Json | null
          status?: string
          student_data?: Json | null
          suspended_until?: string | null
          suspension_reason?: string | null
          timezone?: string | null
          university_data?: Json | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          address?: Json | null
          avatar?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          deleted_at?: string | null
          deletion_reason?: string | null
          email?: string
          first_name?: string | null
          id?: string
          language?: string | null
          last_login_at?: string | null
          last_name?: string | null
          nationality?: string | null
          onboarding?: Json
          phone?: string | null
          preferences?: Json
          role?: string
          sponsor_data?: Json | null
          status?: string
          student_data?: Json | null
          suspended_until?: string | null
          suspension_reason?: string | null
          timezone?: string | null
          university_data?: Json | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: []
      }
      programs: {
        Row: {
          academic_year: string | null
          additional_requirements: Json | null
          application_fee_kobo: number | null
          available_spots: number | null
          code: string
          created_at: string
          currency: string
          current_enrollment: number
          degree_type: string
          department: string | null
          description: string | null
          duration_months: number
          faculty: string | null
          id: string
          intake_end: string | null
          intake_start: string | null
          min_proof_of_funds_ngn: number | null
          name: string
          other_fees_kobo: number | null
          published_at: string | null
          required_documents: string[] | null
          semester: string | null
          status: string
          study_mode: string
          total_capacity: number | null
          tuition_fee_kobo: number | null
          university_id: string
          updated_at: string
          version: number
        }
        Insert: {
          academic_year?: string | null
          additional_requirements?: Json | null
          application_fee_kobo?: number | null
          available_spots?: number | null
          code: string
          created_at?: string
          currency?: string
          current_enrollment?: number
          degree_type: string
          department?: string | null
          description?: string | null
          duration_months: number
          faculty?: string | null
          id?: string
          intake_end?: string | null
          intake_start?: string | null
          min_proof_of_funds_ngn?: number | null
          name: string
          other_fees_kobo?: number | null
          published_at?: string | null
          required_documents?: string[] | null
          semester?: string | null
          status?: string
          study_mode: string
          total_capacity?: number | null
          tuition_fee_kobo?: number | null
          university_id: string
          updated_at?: string
          version?: number
        }
        Update: {
          academic_year?: string | null
          additional_requirements?: Json | null
          application_fee_kobo?: number | null
          available_spots?: number | null
          code?: string
          created_at?: string
          currency?: string
          current_enrollment?: number
          degree_type?: string
          department?: string | null
          description?: string | null
          duration_months?: number
          faculty?: string | null
          id?: string
          intake_end?: string | null
          intake_start?: string | null
          min_proof_of_funds_ngn?: number | null
          name?: string
          other_fees_kobo?: number | null
          published_at?: string | null
          required_documents?: string[] | null
          semester?: string | null
          status?: string
          study_mode?: string
          total_capacity?: number | null
          tuition_fee_kobo?: number | null
          university_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "programs_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          id: string
          user_id: string
          reference: string
          amount_kobo: number
          email: string
          status: string
          description: string
          callback_url: string | null
          metadata: Json | null
          payment_method: string | null
          provider_reference: string | null
          authorization_code: string | null
          failure_reason: string | null
          failure_code: string | null
          refund_reference: string | null
          refund_reason: string | null
          refunded_by: string | null
          initiated_at: string
          completed_at: string | null
          failed_at: string | null
          refunded_at: string | null
          expires_at: string | null
          version: number
          created_at: string
          updated_at: string
          created_by: string | null
          updated_by: string | null
        }
        Insert: {
          id?: string
          user_id: string
          reference: string
          amount_kobo: number
          email: string
          status?: string
          description: string
          callback_url?: string | null
          metadata?: Json | null
          payment_method?: string | null
          provider_reference?: string | null
          authorization_code?: string | null
          failure_reason?: string | null
          failure_code?: string | null
          refund_reference?: string | null
          refund_reason?: string | null
          refunded_by?: string | null
          initiated_at?: string
          completed_at?: string | null
          failed_at?: string | null
          refunded_at?: string | null
          expires_at?: string | null
          version?: number
          created_at?: string
          updated_at?: string
          created_by?: string | null
          updated_by?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          reference?: string
          amount_kobo?: number
          email?: string
          status?: string
          description?: string
          callback_url?: string | null
          metadata?: Json | null
          payment_method?: string | null
          provider_reference?: string | null
          authorization_code?: string | null
          failure_reason?: string | null
          failure_code?: string | null
          refund_reference?: string | null
          refund_reason?: string | null
          refunded_by?: string | null
          initiated_at?: string
          completed_at?: string | null
          failed_at?: string | null
          refunded_at?: string | null
          expires_at?: string | null
          version?: number
          created_at?: string
          updated_at?: string
          created_by?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      share_link_accesses: {
        Row: {
          accessed_at: string
          id: string
          share_link_id: string
          user_agent: string | null
          viewer_email: string | null
          viewer_ip: unknown
        }
        Insert: {
          accessed_at?: string
          id?: string
          share_link_id: string
          user_agent?: string | null
          viewer_email?: string | null
          viewer_ip?: unknown
        }
        Update: {
          accessed_at?: string
          id?: string
          share_link_id?: string
          user_agent?: string | null
          viewer_email?: string | null
          viewer_ip?: unknown
        }
        Relationships: [
          {
            foreignKeyName: "share_link_accesses_share_link_id_fkey"
            columns: ["share_link_id"]
            isOneToOne: false
            referencedRelation: "share_links"
            referencedColumns: ["id"]
          },
        ]
      }
      share_links: {
        Row: {
          allow_download: boolean
          allowed_domains: string[] | null
          created_at: string
          created_by: string
          document_id: string
          expires_at: string | null
          id: string
          last_accessed_at: string | null
          max_views: number | null
          name: string | null
          password_hash: string | null
          requires_email: boolean
          requires_password: boolean
          revoked_at: string | null
          revoked_by: string | null
          show_name: boolean
          show_sensitive_data: boolean
          show_verification_status: boolean
          status: string
          token: string
          view_count: number
          watermark_enabled: boolean
        }
        Insert: {
          allow_download?: boolean
          allowed_domains?: string[] | null
          created_at?: string
          created_by: string
          document_id: string
          expires_at?: string | null
          id?: string
          last_accessed_at?: string | null
          max_views?: number | null
          name?: string | null
          password_hash?: string | null
          requires_email?: boolean
          requires_password?: boolean
          revoked_at?: string | null
          revoked_by?: string | null
          show_name?: boolean
          show_sensitive_data?: boolean
          show_verification_status?: boolean
          status?: string
          token: string
          view_count?: number
          watermark_enabled?: boolean
        }
        Update: {
          allow_download?: boolean
          allowed_domains?: string[] | null
          created_at?: string
          created_by?: string
          document_id?: string
          expires_at?: string | null
          id?: string
          last_accessed_at?: string | null
          max_views?: number | null
          name?: string | null
          password_hash?: string | null
          requires_email?: boolean
          requires_password?: boolean
          revoked_at?: string | null
          revoked_by?: string | null
          show_name?: boolean
          show_sensitive_data?: boolean
          show_verification_status?: boolean
          status?: string
          token?: string
          view_count?: number
          watermark_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "share_links_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "share_links_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "share_links_revoked_by_fkey"
            columns: ["revoked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsor_invitations: {
        Row: {
          created_at: string
          decline_reason: string | null
          expires_at: string
          id: string
          last_sent_at: string | null
          personal_message: string | null
          proposed_relationship: string | null
          responded_at: string | null
          resultant_sponsorship_id: string | null
          send_count: number
          sent_at: string | null
          sponsor_email: string
          sponsor_name: string | null
          status: string
          student_id: string
          token: string
          token_hash: string
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          decline_reason?: string | null
          expires_at: string
          id?: string
          last_sent_at?: string | null
          personal_message?: string | null
          proposed_relationship?: string | null
          responded_at?: string | null
          resultant_sponsorship_id?: string | null
          send_count?: number
          sent_at?: string | null
          sponsor_email: string
          sponsor_name?: string | null
          status?: string
          student_id: string
          token: string
          token_hash: string
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          decline_reason?: string | null
          expires_at?: string
          id?: string
          last_sent_at?: string | null
          personal_message?: string | null
          proposed_relationship?: string | null
          responded_at?: string | null
          resultant_sponsorship_id?: string | null
          send_count?: number
          sent_at?: string | null
          sponsor_email?: string
          sponsor_name?: string | null
          status?: string
          student_id?: string
          token?: string
          token_hash?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "sponsor_invitations_resultant_sponsorship_id_fkey"
            columns: ["resultant_sponsorship_id"]
            isOneToOne: false
            referencedRelation: "sponsorships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsor_invitations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsorships: {
        Row: {
          committed_amount_kobo: number | null
          created_at: string
          created_by: string | null
          currency: string | null
          end_date: string | null
          funding_purpose: string | null
          id: string
          relationship: string
          relationship_description: string | null
          sponsor_id: string
          start_date: string | null
          status: string
          student_id: string
          terminated_at: string | null
          terminated_by: string | null
          termination_reason: string | null
          updated_at: string
          updated_by: string | null
          version: number
        }
        Insert: {
          committed_amount_kobo?: number | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          end_date?: string | null
          funding_purpose?: string | null
          id?: string
          relationship: string
          relationship_description?: string | null
          sponsor_id: string
          start_date?: string | null
          status?: string
          student_id: string
          terminated_at?: string | null
          terminated_by?: string | null
          termination_reason?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Update: {
          committed_amount_kobo?: number | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          end_date?: string | null
          funding_purpose?: string | null
          id?: string
          relationship?: string
          relationship_description?: string | null
          sponsor_id?: string
          start_date?: string | null
          status?: string
          student_id?: string
          terminated_at?: string | null
          terminated_by?: string | null
          termination_reason?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "sponsorships_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorships_sponsor_id_fkey"
            columns: ["sponsor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorships_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorships_terminated_by_fkey"
            columns: ["terminated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsorships_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      statement_transactions: {
        Row: {
          amount_kobo: number
          balance_after_kobo: number | null
          bank_account_id: string
          category: string | null
          counterparty: string | null
          created_at: string
          currency: string
          id: string
          is_recurring: boolean | null
          is_salary: boolean | null
          is_suspicious: boolean | null
          mono_transaction_id: string | null
          narration: string
          reference: string | null
          statement_id: string
          subcategory: string | null
          suspicion_reason: string | null
          transaction_date: string
          transaction_type: string
          value_date: string | null
        }
        Insert: {
          amount_kobo: number
          balance_after_kobo?: number | null
          bank_account_id: string
          category?: string | null
          counterparty?: string | null
          created_at?: string
          currency?: string
          id?: string
          is_recurring?: boolean | null
          is_salary?: boolean | null
          is_suspicious?: boolean | null
          mono_transaction_id?: string | null
          narration: string
          reference?: string | null
          statement_id: string
          subcategory?: string | null
          suspicion_reason?: string | null
          transaction_date: string
          transaction_type: string
          value_date?: string | null
        }
        Update: {
          amount_kobo?: number
          balance_after_kobo?: number | null
          bank_account_id?: string
          category?: string | null
          counterparty?: string | null
          created_at?: string
          currency?: string
          id?: string
          is_recurring?: boolean | null
          is_salary?: boolean | null
          is_suspicious?: boolean | null
          mono_transaction_id?: string | null
          narration?: string
          reference?: string | null
          statement_id?: string
          subcategory?: string | null
          suspicion_reason?: string | null
          transaction_date?: string
          transaction_type?: string
          value_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "statement_transactions_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_transactions_statement_id_fkey"
            columns: ["statement_id"]
            isOneToOne: false
            referencedRelation: "bank_statements"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          amount_kobo: number
          auto_renew: boolean
          billing_cycle: string
          cancellation_effective_date: string | null
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          currency: string
          current_period_end: string
          current_period_start: string
          id: string
          last_payment_amount_kobo: number | null
          last_payment_at: string | null
          next_payment_at: string | null
          pause_reason: string | null
          paused_at: string | null
          payment_retry_count: number
          paystack_email_token: string | null
          paystack_subscription_code: string | null
          pending_plan_change: string | null
          plan_change_effective_date: string | null
          plan_type: string
          resume_date: string | null
          status: string
          updated_at: string
          user_id: string
          version: number
          wallet_id: string | null
        }
        Insert: {
          amount_kobo: number
          auto_renew?: boolean
          billing_cycle: string
          cancellation_effective_date?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          currency?: string
          current_period_end: string
          current_period_start: string
          id?: string
          last_payment_amount_kobo?: number | null
          last_payment_at?: string | null
          next_payment_at?: string | null
          pause_reason?: string | null
          paused_at?: string | null
          payment_retry_count?: number
          paystack_email_token?: string | null
          paystack_subscription_code?: string | null
          pending_plan_change?: string | null
          plan_change_effective_date?: string | null
          plan_type: string
          resume_date?: string | null
          status?: string
          updated_at?: string
          user_id: string
          version?: number
          wallet_id?: string | null
        }
        Update: {
          amount_kobo?: number
          auto_renew?: boolean
          billing_cycle?: string
          cancellation_effective_date?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string
          current_period_start?: string
          id?: string
          last_payment_amount_kobo?: number | null
          last_payment_at?: string | null
          next_payment_at?: string | null
          pause_reason?: string | null
          paused_at?: string | null
          payment_retry_count?: number
          paystack_email_token?: string | null
          paystack_subscription_code?: string | null
          pending_plan_change?: string | null
          plan_change_effective_date?: string | null
          plan_type?: string
          resume_date?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          version?: number
          wallet_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount_kobo: number
          completed_at: string | null
          created_at: string
          created_by: string | null
          currency: string
          description: string
          expires_at: string | null
          failed_at: string | null
          failure_code: string | null
          failure_reason: string | null
          id: string
          metadata: Json | null
          provider: string
          provider_reference: string | null
          reference: string
          refund_reason: string | null
          refund_reference: string | null
          refunded_at: string | null
          refunded_by: string | null
          status: string
          transaction_type: string
          updated_at: string
          updated_by: string | null
          user_id: string
          version: number
          wallet_id: string | null
        }
        Insert: {
          amount_kobo: number
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          description: string
          expires_at?: string | null
          failed_at?: string | null
          failure_code?: string | null
          failure_reason?: string | null
          id?: string
          metadata?: Json | null
          provider?: string
          provider_reference?: string | null
          reference: string
          refund_reason?: string | null
          refund_reference?: string | null
          refunded_at?: string | null
          refunded_by?: string | null
          status?: string
          transaction_type: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
          version?: number
          wallet_id?: string | null
        }
        Update: {
          amount_kobo?: number
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string
          expires_at?: string | null
          failed_at?: string | null
          failure_code?: string | null
          failure_reason?: string | null
          id?: string
          metadata?: Json | null
          provider?: string
          provider_reference?: string | null
          reference?: string
          refund_reason?: string | null
          refund_reference?: string | null
          refunded_at?: string | null
          refunded_by?: string | null
          status?: string
          transaction_type?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
          version?: number
          wallet_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_refunded_by_fkey"
            columns: ["refunded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_results: {
        Row: {
          completed_at: string | null
          confidence: number
          created_at: string
          details: Json
          duration_ms: number | null
          error_code: string | null
          error_message: string | null
          id: string
          provider: string | null
          provider_reference: string | null
          provider_response: Json | null
          started_at: string
          step_type: string
          success: boolean
          verification_id: string
        }
        Insert: {
          completed_at?: string | null
          confidence: number
          created_at?: string
          details?: Json
          duration_ms?: number | null
          error_code?: string | null
          error_message?: string | null
          id?: string
          provider?: string | null
          provider_reference?: string | null
          provider_response?: Json | null
          started_at?: string
          step_type: string
          success: boolean
          verification_id: string
        }
        Update: {
          completed_at?: string | null
          confidence?: number
          created_at?: string
          details?: Json
          duration_ms?: number | null
          error_code?: string | null
          error_message?: string | null
          id?: string
          provider?: string | null
          provider_reference?: string | null
          provider_response?: Json | null
          started_at?: string
          step_type?: string
          success?: boolean
          verification_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_results_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      verifications: {
        Row: {
          certificate_id: string | null
          created_at: string
          created_by: string | null
          document_id: string
          expires_at: string | null
          id: string
          rejection_reason: string | null
          risk_level: string
          status: string
          tier: string
          trust_score: number | null
          updated_at: string
          updated_by: string | null
          user_id: string
          version: number
        }
        Insert: {
          certificate_id?: string | null
          created_at?: string
          created_by?: string | null
          document_id: string
          expires_at?: string | null
          id?: string
          rejection_reason?: string | null
          risk_level?: string
          status?: string
          tier: string
          trust_score?: number | null
          updated_at?: string
          updated_by?: string | null
          user_id: string
          version?: number
        }
        Update: {
          certificate_id?: string | null
          created_at?: string
          created_by?: string | null
          document_id?: string
          expires_at?: string | null
          id?: string
          rejection_reason?: string | null
          risk_level?: string
          status?: string
          tier?: string
          trust_score?: number | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "verifications_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verifications_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verifications_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          available_balance_kobo: number | null
          created_at: string
          created_by: string | null
          free_verifications_max: number
          free_verifications_used: number
          frozen_at: string | null
          frozen_by: string | null
          frozen_reason: string | null
          id: string
          quota_period_end: string
          quota_period_start: string
          reserved_balance_kobo: number
          status: string
          total_balance_kobo: number
          updated_at: string
          updated_by: string | null
          user_id: string
          version: number
        }
        Insert: {
          available_balance_kobo?: number | null
          created_at?: string
          created_by?: string | null
          free_verifications_max?: number
          free_verifications_used?: number
          frozen_at?: string | null
          frozen_by?: string | null
          frozen_reason?: string | null
          id?: string
          quota_period_end?: string
          quota_period_start?: string
          reserved_balance_kobo?: number
          status?: string
          total_balance_kobo?: number
          updated_at?: string
          updated_by?: string | null
          user_id: string
          version?: number
        }
        Update: {
          available_balance_kobo?: number | null
          created_at?: string
          created_by?: string | null
          free_verifications_max?: number
          free_verifications_used?: number
          frozen_at?: string | null
          frozen_by?: string | null
          frozen_reason?: string | null
          id?: string
          quota_period_end?: string
          quota_period_start?: string
          reserved_balance_kobo?: number
          status?: string
          total_balance_kobo?: number
          updated_at?: string
          updated_by?: string | null
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "wallets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallets_frozen_by_fkey"
            columns: ["frozen_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallets_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      webhooks: {
        Row: {
          id: string
          partner_id: string
          url: string
          events: string[]
          status: string
          secret: string
          success_count: number
          failure_count: number
          last_triggered_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          partner_id: string
          url: string
          events: string[]
          status?: string
          secret: string
          success_count?: number
          failure_count?: number
          last_triggered_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          partner_id?: string
          url?: string
          events?: string[]
          status?: string
          secret?: string
          success_count?: number
          failure_count?: number
          last_triggered_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhooks_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancel_expired_reservations: { Args: never; Returns: number }
      expire_pending_transactions: { Args: never; Returns: number }
      expire_share_links: { Args: never; Returns: number }
      generate_application_number: {
        Args: { p_university_id: string; p_year?: number }
        Returns: string
      }
      generate_transaction_reference: {
        Args: { p_prefix?: string }
        Returns: string
      }
      get_or_create_wallet: {
        Args: { p_user_id: string }
        Returns: {
          available_balance_kobo: number | null
          created_at: string
          created_by: string | null
          free_verifications_max: number
          free_verifications_used: number
          frozen_at: string | null
          frozen_by: string | null
          frozen_reason: string | null
          id: string
          quota_period_end: string
          quota_period_start: string
          reserved_balance_kobo: number
          status: string
          total_balance_kobo: number
          updated_at: string
          updated_by: string | null
          user_id: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "wallets"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_unread_notification_count: {
        Args: { p_user_id: string }
        Returns: number
      }
      get_user_role: { Args: never; Returns: string }
      get_user_verification_stats: {
        Args: { p_user_id: string }
        Returns: {
          average_trust_score: number
          pending_verifications: number
          total_documents: number
          verified_documents: number
        }[]
      }
      get_wallet_transaction_summary: {
        Args: { p_days?: number; p_user_id: string }
        Returns: {
          net_change_kobo: number
          total_credits_kobo: number
          total_debits_kobo: number
          transaction_count: number
        }[]
      }
      is_admin: { Args: never; Returns: boolean }
      is_university: { Args: never; Returns: boolean }
      reset_free_verification_quotas: { Args: never; Returns: number }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

