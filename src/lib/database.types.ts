
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "applications": {
                  Row: {
                    "cover_note": string | null,"created_at": string,"id": string,"job_id": string,"pilot_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cover_note"?: string | null,"created_at"?: string,"id"?: string,"job_id": string,"pilot_id"?: string,"status"?: string
                  }
                  Update: {
                    "cover_note"?: string | null,"created_at"?: string,"id"?: string,"job_id"?: string,"pilot_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "applications_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "applications_pilot_id_fkey"
      columns: ["pilot_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"attendees": {
                  Row: {
                    "attended": boolean | null,"booking_id": string,"certificate_issued": boolean,"email": string | null,"full_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attended"?: boolean | null,"booking_id": string,"certificate_issued"?: boolean,"email"?: string | null,"full_name": string,"id"?: string
                  }
                  Update: {
                    "attended"?: boolean | null,"booking_id"?: string,"certificate_issued"?: boolean,"email"?: string | null,"full_name"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendees_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"bids": {
                  Row: {
                    "amount_cents": number,"bidder_id": string,"company_name": string | null,"created_at": string,"gig_id": string,"id": string,"includes_vat": boolean,"message": string,"notified": (string)[],"operator_certificate": string,"status": string,"timeline": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"bidder_id"?: string,"company_name"?: string | null,"created_at"?: string,"gig_id": string,"id"?: string,"includes_vat"?: boolean,"message": string,"notified"?: (string)[],"operator_certificate": string,"status"?: string,"timeline"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"bidder_id"?: string,"company_name"?: string | null,"created_at"?: string,"gig_id"?: string,"id"?: string,"includes_vat"?: boolean,"message"?: string,"notified"?: (string)[],"operator_certificate"?: string,"status"?: string,"timeline"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bids_bidder_id_fkey"
      columns: ["bidder_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bids_gig_id_fkey"
      columns: ["gig_id"]
isOneToOne: false
      referencedRelation: "gigs"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "amount_cents": number,"company": string | null,"contact_name": string,"created_at": string,"email": string,"emails_sent": (string)[],"hold_expires_at": string | null,"id": string,"notes": string | null,"paid_at": string | null,"payment_method": string,"paystack_reference": string | null,"phone": string,"reference": string,"seats": number,"session_id": string,"status": string,"user_id": string | null,"vat_number": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"company"?: string | null,"contact_name": string,"created_at"?: string,"email": string,"emails_sent"?: (string)[],"hold_expires_at"?: string | null,"id"?: string,"notes"?: string | null,"paid_at"?: string | null,"payment_method": string,"paystack_reference"?: string | null,"phone": string,"reference"?: string,"seats": number,"session_id": string,"status"?: string,"user_id"?: string | null,"vat_number"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"company"?: string | null,"contact_name"?: string,"created_at"?: string,"email"?: string,"emails_sent"?: (string)[],"hold_expires_at"?: string | null,"id"?: string,"notes"?: string | null,"paid_at"?: string | null,"payment_method"?: string,"paystack_reference"?: string | null,"phone"?: string,"reference"?: string,"seats"?: number,"session_id"?: string,"status"?: string,"user_id"?: string | null,"vat_number"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "session_availability"
      referencedColumns: ["session_id"]
    },{
      foreignKeyName: "bookings_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "upcoming_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"course_levels": {
                  Row: {
                    "active": boolean,"course_id": string,"days": number,"extra_outcomes": (string)[],"format": string,"id": string,"name": string,"price_cents": number,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"course_id": string,"days": number,"extra_outcomes"?: (string)[],"format"?: string,"id"?: string,"name": string,"price_cents": number,"sort"?: number
                  }
                  Update: {
                    "active"?: boolean,"course_id"?: string,"days"?: number,"extra_outcomes"?: (string)[],"format"?: string,"id"?: string,"name"?: string,"price_cents"?: number,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "course_levels_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"courses": {
                  Row: {
                    "active": boolean,"audience": (string)[],"bring": (string)[],"created_at": string,"id": string,"included": (string)[],"number": number,"outcomes": (string)[],"requirements": (string)[],"slug": string,"summary": string,"syllabus_path": string | null,"tagline": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"audience"?: (string)[],"bring"?: (string)[],"created_at"?: string,"id"?: string,"included"?: (string)[],"number"?: number,"outcomes"?: (string)[],"requirements"?: (string)[],"slug": string,"summary"?: string,"syllabus_path"?: string | null,"tagline"?: string,"title": string
                  }
                  Update: {
                    "active"?: boolean,"audience"?: (string)[],"bring"?: (string)[],"created_at"?: string,"id"?: string,"included"?: (string)[],"number"?: number,"outcomes"?: (string)[],"requirements"?: (string)[],"slug"?: string,"summary"?: string,"syllabus_path"?: string | null,"tagline"?: string,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"employers": {
                  Row: {
                    "approved": boolean,"company_name": string,"contact_phone": string | null,"created_at": string,"description": string | null,"id": string,"owner_id": string,"region": string | null,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "approved"?: boolean,"company_name": string,"contact_phone"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"owner_id"?: string,"region"?: string | null,"website"?: string | null
                  }
                  Update: {
                    "approved"?: boolean,"company_name"?: string,"contact_phone"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"owner_id"?: string,"region"?: string | null,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"experience": {
                  Row: {
                    "created_at": string,"description": string | null,"end_date": string | null,"id": string,"location": string | null,"organisation": string | null,"start_date": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"end_date"?: string | null,"id"?: string,"location"?: string | null,"organisation"?: string | null,"start_date"?: string | null,"title": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"end_date"?: string | null,"id"?: string,"location"?: string | null,"organisation"?: string | null,"start_date"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "experience_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"gigs": {
                  Row: {
                    "budget": string | null,"category": string,"closes_on": string | null,"created_at": string,"deliverables": string | null,"description": string,"flexible_date": boolean,"id": string,"location": string,"posted_by": string,"preferred_date": string | null,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "budget"?: string | null,"category": string,"closes_on"?: string | null,"created_at"?: string,"deliverables"?: string | null,"description": string,"flexible_date"?: boolean,"id"?: string,"location": string,"posted_by"?: string,"preferred_date"?: string | null,"status"?: string,"title": string
                  }
                  Update: {
                    "budget"?: string | null,"category"?: string,"closes_on"?: string | null,"created_at"?: string,"deliverables"?: string | null,"description"?: string,"flexible_date"?: boolean,"id"?: string,"location"?: string,"posted_by"?: string,"preferred_date"?: string | null,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "gigs_posted_by_fkey"
      columns: ["posted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"jobs": {
                  Row: {
                    "closes_on": string | null,"created_at": string,"description": string,"employer_id": string,"id": string,"job_type": string,"location": string,"pay": string | null,"requirements": string | null,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closes_on"?: string | null,"created_at"?: string,"description": string,"employer_id": string,"id"?: string,"job_type": string,"location": string,"pay"?: string | null,"requirements"?: string | null,"status"?: string,"title": string
                  }
                  Update: {
                    "closes_on"?: string | null,"created_at"?: string,"description"?: string,"employer_id"?: string,"id"?: string,"job_type"?: string,"location"?: string,"pay"?: string | null,"requirements"?: string | null,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "jobs_employer_id_fkey"
      columns: ["employer_id"]
isOneToOne: false
      referencedRelation: "employers"
      referencedColumns: ["id"]
    }
                  ]
                },"listing_enquiries": {
                  Row: {
                    "buyer_id": string,"created_at": string,"emailed": boolean,"id": string,"listing_id": string,"message": string,"offer_cents": number | null,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "buyer_id"?: string,"created_at"?: string,"emailed"?: boolean,"id"?: string,"listing_id": string,"message": string,"offer_cents"?: number | null,"phone"?: string | null
                  }
                  Update: {
                    "buyer_id"?: string,"created_at"?: string,"emailed"?: boolean,"id"?: string,"listing_id"?: string,"message"?: string,"offer_cents"?: number | null,"phone"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "listing_enquiries_buyer_id_fkey"
      columns: ["buyer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listing_enquiries_listing_id_fkey"
      columns: ["listing_id"]
isOneToOne: false
      referencedRelation: "listings"
      referencedColumns: ["id"]
    }
                  ]
                },"listing_reports": {
                  Row: {
                    "created_at": string,"id": string,"listing_id": string,"reason": string,"reporter_id": string,"resolved": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"listing_id": string,"reason": string,"reporter_id"?: string,"resolved"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"listing_id"?: string,"reason"?: string,"reporter_id"?: string,"resolved"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "listing_reports_listing_id_fkey"
      columns: ["listing_id"]
isOneToOne: false
      referencedRelation: "listings"
      referencedColumns: ["id"]
    }
                  ]
                },"listings": {
                  Row: {
                    "brand": string | null,"category": string,"condition": string,"created_at": string,"description": string,"flight_hours": number | null,"id": string,"includes": string | null,"location": string,"model": string | null,"negotiable": boolean,"photos": (string)[],"price_cents": number | null,"seller_declaration_at": string,"seller_id": string,"serial_number": string | null,"shop_name": string | null,"shop_url": string | null,"status": string,"title": string,"updated_at": string,"views": number
                  }
                  ComputedFields: never
                  Insert: {
                    "brand"?: string | null,"category": string,"condition": string,"created_at"?: string,"description"?: string,"flight_hours"?: number | null,"id"?: string,"includes"?: string | null,"location": string,"model"?: string | null,"negotiable"?: boolean,"photos"?: (string)[],"price_cents"?: number | null,"seller_declaration_at"?: string,"seller_id"?: string,"serial_number"?: string | null,"shop_name"?: string | null,"shop_url"?: string | null,"status"?: string,"title": string,"updated_at"?: string,"views"?: number
                  }
                  Update: {
                    "brand"?: string | null,"category"?: string,"condition"?: string,"created_at"?: string,"description"?: string,"flight_hours"?: number | null,"id"?: string,"includes"?: string | null,"location"?: string,"model"?: string | null,"negotiable"?: boolean,"photos"?: (string)[],"price_cents"?: number | null,"seller_declaration_at"?: string,"seller_id"?: string,"serial_number"?: string | null,"shop_name"?: string | null,"shop_url"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string,"views"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "listings_seller_id_fkey"
      columns: ["seller_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"logbook_entries": {
                  Row: {
                    "aircraft": string,"created_at": string,"day_night": string,"deleted": boolean,"flight_date": string,"flights": number,"id": string,"instructor_licence": string | null,"instructor_name": string | null,"instructor_signed": boolean,"landing_place": string | null,"landing_time": string | null,"location": string | null,"minutes": number,"operation": string,"purpose": string | null,"registration": string | null,"remarks": string | null,"role": string,"rpa_class": string | null,"session_type": string,"signed_at": string | null,"takeoff_place": string | null,"takeoff_time": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aircraft": string,"created_at"?: string,"day_night"?: string,"deleted"?: boolean,"flight_date": string,"flights"?: number,"id"?: string,"instructor_licence"?: string | null,"instructor_name"?: string | null,"instructor_signed"?: boolean,"landing_place"?: string | null,"landing_time"?: string | null,"location"?: string | null,"minutes": number,"operation"?: string,"purpose"?: string | null,"registration"?: string | null,"remarks"?: string | null,"role"?: string,"rpa_class"?: string | null,"session_type"?: string,"signed_at"?: string | null,"takeoff_place"?: string | null,"takeoff_time"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "aircraft"?: string,"created_at"?: string,"day_night"?: string,"deleted"?: boolean,"flight_date"?: string,"flights"?: number,"id"?: string,"instructor_licence"?: string | null,"instructor_name"?: string | null,"instructor_signed"?: boolean,"landing_place"?: string | null,"landing_time"?: string | null,"location"?: string | null,"minutes"?: number,"operation"?: string,"purpose"?: string | null,"registration"?: string | null,"remarks"?: string | null,"role"?: string,"rpa_class"?: string | null,"session_type"?: string,"signed_at"?: string | null,"takeoff_place"?: string | null,"takeoff_time"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"logbook_prints": {
                  Row: {
                    "entries": number,"from_date": string | null,"id": string,"printed_at": string,"to_date": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "entries"?: number,"from_date"?: string | null,"id"?: string,"printed_at"?: string,"to_date"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "entries"?: number,"from_date"?: string | null,"id"?: string,"printed_at"?: string,"to_date"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "available": boolean,"avatar_path": string | null,"bio": string | null,"created_at": string,"email": string | null,"experience_years": number | null,"full_name": string,"headline": string | null,"id": string,"phone": string | null,"privacy_accepted_at": string | null,"privacy_version": string | null,"ratings": (string)[],"region": string | null,"role": Database["public"]['Enums']["user_role"],"rpc_number": string | null,"terms_accepted_at": string | null,"terms_version": string | null,"updated_at": string,"visible_to_employers": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "available"?: boolean,"avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"email"?: string | null,"experience_years"?: number | null,"full_name"?: string,"headline"?: string | null,"id": string,"phone"?: string | null,"privacy_accepted_at"?: string | null,"privacy_version"?: string | null,"ratings"?: (string)[],"region"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"rpc_number"?: string | null,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"updated_at"?: string,"visible_to_employers"?: boolean
                  }
                  Update: {
                    "available"?: boolean,"avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"email"?: string | null,"experience_years"?: number | null,"full_name"?: string,"headline"?: string | null,"id"?: string,"phone"?: string | null,"privacy_accepted_at"?: string | null,"privacy_version"?: string | null,"ratings"?: (string)[],"region"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"rpc_number"?: string | null,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"updated_at"?: string,"visible_to_employers"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"qualifications": {
                  Row: {
                    "created_at": string,"expires_on": string | null,"file_path": string | null,"id": string,"issued_on": string | null,"issuer": string | null,"kind": string,"number": string | null,"title": string,"user_id": string,"verified": boolean,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expires_on"?: string | null,"file_path"?: string | null,"id"?: string,"issued_on"?: string | null,"issuer"?: string | null,"kind": string,"number"?: string | null,"title": string,"user_id"?: string,"verified"?: boolean,"verified_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"expires_on"?: string | null,"file_path"?: string | null,"id"?: string,"issued_on"?: string | null,"issuer"?: string | null,"kind"?: string,"number"?: string | null,"title"?: string,"user_id"?: string,"verified"?: boolean,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "qualifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"resource_locked": {
                  Row: {
                    "body": string,"resource_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"resource_id": string
                  }
                  Update: {
                    "body"?: string,"resource_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "resource_locked_resource_id_fkey"
      columns: ["resource_id"]
isOneToOne: true
      referencedRelation: "resources"
      referencedColumns: ["id"]
    }
                  ]
                },"resource_purchases": {
                  Row: {
                    "amount_cents": number,"created_at": string,"email": string,"emailed": boolean,"id": string,"notes": string | null,"paid_at": string | null,"paystack_reference": string | null,"reference": string,"resource_id": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"email": string,"emailed"?: boolean,"id"?: string,"notes"?: string | null,"paid_at"?: string | null,"paystack_reference"?: string | null,"reference"?: string,"resource_id": string,"status"?: string,"user_id": string
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"email"?: string,"emailed"?: boolean,"id"?: string,"notes"?: string | null,"paid_at"?: string | null,"paystack_reference"?: string | null,"reference"?: string,"resource_id"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "resource_purchases_resource_id_fkey"
      columns: ["resource_id"]
isOneToOne: false
      referencedRelation: "resources"
      referencedColumns: ["id"]
    }
                  ]
                },"resources": {
                  Row: {
                    "body": string,"category": string,"course_id": string | null,"created_at": string,"external_url": string | null,"featured": boolean,"file_path": string | null,"id": string,"kind": string,"price_cents": number,"published": boolean,"read_minutes": number | null,"sort": number,"summary": string,"title": string,"updated_at": string,"video_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"category"?: string,"course_id"?: string | null,"created_at"?: string,"external_url"?: string | null,"featured"?: boolean,"file_path"?: string | null,"id"?: string,"kind"?: string,"price_cents"?: number,"published"?: boolean,"read_minutes"?: number | null,"sort"?: number,"summary"?: string,"title": string,"updated_at"?: string,"video_url"?: string | null
                  }
                  Update: {
                    "body"?: string,"category"?: string,"course_id"?: string | null,"created_at"?: string,"external_url"?: string | null,"featured"?: boolean,"file_path"?: string | null,"id"?: string,"kind"?: string,"price_cents"?: number,"published"?: boolean,"read_minutes"?: number | null,"sort"?: number,"summary"?: string,"title"?: string,"updated_at"?: string,"video_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "resources_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"sessions": {
                  Row: {
                    "capacity": number,"created_at": string,"end_date": string,"id": string,"level_id": string,"min_students": number,"notes": string | null,"start_date": string,"status": string,"venue": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity"?: number,"created_at"?: string,"end_date": string,"id"?: string,"level_id": string,"min_students"?: number,"notes"?: string | null,"start_date": string,"status"?: string,"venue"?: string
                  }
                  Update: {
                    "capacity"?: number,"created_at"?: string,"end_date"?: string,"id"?: string,"level_id"?: string,"min_students"?: number,"notes"?: string | null,"start_date"?: string,"status"?: string,"venue"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sessions_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "course_levels"
      referencedColumns: ["id"]
    }
                  ]
                },"site_settings": {
                  Row: {
                    "key": string,"updated_at": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"value": NonNullable<Json>
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"staff_requests": {
                  Row: {
                    "admin_notes": string | null,"company": string,"contact_name": string,"created_at": string,"created_by": string | null,"details": string,"duration": string | null,"email": string,"emailed": boolean,"id": string,"location": string | null,"people_needed": number | null,"phone": string,"request_type": string,"start_date": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_notes"?: string | null,"company": string,"contact_name": string,"created_at"?: string,"created_by"?: string | null,"details": string,"duration"?: string | null,"email": string,"emailed"?: boolean,"id"?: string,"location"?: string | null,"people_needed"?: number | null,"phone": string,"request_type": string,"start_date"?: string | null,"status"?: string
                  }
                  Update: {
                    "admin_notes"?: string | null,"company"?: string,"contact_name"?: string,"created_at"?: string,"created_by"?: string | null,"details"?: string,"duration"?: string | null,"email"?: string,"emailed"?: boolean,"id"?: string,"location"?: string | null,"people_needed"?: number | null,"phone"?: string,"request_type"?: string,"start_date"?: string | null,"status"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "session_availability": {
                  Row: {
                    "capacity": number,"seats_taken": number | null,"session_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"upcoming_sessions": {
                  Row: {
                    "course_id": string,"course_slug": string,"course_title": string,"days": number,"end_date": string,"id": string,"level_id": string,"level_name": string,"price_cents": number,"seats_left": number | null,"start_date": string,"status": string,"venue": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "course_levels_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_level_id_fkey"
      columns: ["level_id"]
isOneToOne: false
      referencedRelation: "course_levels"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "accept_bid":
{ Args: { "p_bid": string }; Returns: undefined
                           },
"can_access_resource":
{ Args: { "p_resource": string }; Returns: boolean
                           },
"can_use_marketplace":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"can_view_pilot":
{ Args: { "p_pilot": string }; Returns: boolean
                           },
"count_listing_view":
{ Args: { "p_listing": string }; Returns: undefined
                           },
"create_booking":
{ Args: { "p_attendees": Json,"p_company": string,"p_contact_name": string,"p_email": string,"p_payment_method": string,"p_phone": string,"p_session_id": string,"p_vat_number": string }; Returns: {
              "amount_cents": number,"reference": string,"status": string
            }[]
                           },
"feature_on":
{ Args: { "p_key": string }; Returns: boolean
                           },
"get_booking":
{ Args: { "p_reference": string }; Returns: {
              "amount_cents": number,"contact_name": string,"course_title": string,"email": string,"end_date": string,"hold_expires_at": string,"level_name": string,"payment_method": string,"reference": string,"seats": number,"start_date": string,"status": string,"venue": string
            }[]
                           },
"gig_bid_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "bids": number,"gig_id": string
            }[]
                           },
"gig_contacts":
{ Args: { "p_gig": string }; Returns: {
              "company_name": string,"pilot_email": string,"pilot_name": string,"pilot_phone": string,"poster_email": string,"poster_name": string,"poster_phone": string
            }[]
                           },
"has_bid_on":
{ Args: { "p_gig": string }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_approved_employer":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_my_bidder":
{ Args: { "p_user": string }; Returns: boolean
                           },
"is_my_enquirer":
{ Args: { "p_user": string }; Returns: boolean
                           },
"listing_contact":
{ Args: { "p_listing": string }; Returns: {
              "email": string,"full_name": string,"phone": string
            }[]
                           },
"listing_seller":
{ Args: { "p_listing": string }; Returns: {
              "first_name": string,"member_since": string,"region": string,"verified_pilot": boolean
            }[]
                           },
"owns_gig":
{ Args: { "p_gig": string }; Returns: boolean
                           },
"pilot_hours":
{ Args: { "p_user": string }; Returns: {
              "bvlos_minutes": number,"total_flights": number,"total_minutes": number
            }[]
                           },
"start_resource_purchase":
{ Args: { "p_resource": string }; Returns: string
                           }
          }
          Enums: {
            "user_role": "pilot"|"employer"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "user_role": ["pilot", "employer", "admin"]
          }
        }
} as const
