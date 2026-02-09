-- Migration: Add delivery address columns to shipments table
-- Date: 2026-02-08
-- Purpose: Support map-based shipment creation with delivery address and coordinates

-- Add delivery address columns
ALTER TABLE core.shipments
ADD COLUMN IF NOT EXISTS buyer_msme_id UUID REFERENCES core.msmes(msme_id),
ADD COLUMN IF NOT EXISTS delivery_street TEXT,
ADD COLUMN IF NOT EXISTS delivery_city TEXT,
ADD COLUMN IF NOT EXISTS delivery_state TEXT,
ADD COLUMN IF NOT EXISTS delivery_pincode VARCHAR(6),
ADD COLUMN IF NOT EXISTS delivery_latitude DECIMAL(10, 8),
ADD COLUMN IF NOT EXISTS delivery_longitude DECIMAL(11, 8),
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_shipments_buyer_msme_id ON core.shipments(buyer_msme_id);
CREATE INDEX IF NOT EXISTS idx_shipments_delivery_location ON core.shipments(delivery_latitude, delivery_longitude) WHERE delivery_latitude IS NOT NULL AND delivery_longitude IS NOT NULL;

-- Add comments
COMMENT ON COLUMN core.shipments.buyer_msme_id IS 'MSME receiving the shipment';
COMMENT ON COLUMN core.shipments.delivery_street IS 'Delivery address street';
COMMENT ON COLUMN core.shipments.delivery_city IS 'Delivery address city';
COMMENT ON COLUMN core.shipments.delivery_state IS 'Delivery address state';
COMMENT ON COLUMN core.shipments.delivery_pincode IS 'Delivery address 6-digit pincode';
COMMENT ON COLUMN core.shipments.delivery_latitude IS 'Delivery location latitude (-90 to 90)';
COMMENT ON COLUMN core.shipments.delivery_longitude IS 'Delivery location longitude (-180 to 180)';
COMMENT ON COLUMN core.shipments.notes IS 'Additional notes for the shipment (max 500 characters)';

-- Add check constraints for coordinates
ALTER TABLE core.shipments
ADD CONSTRAINT chk_delivery_latitude CHECK (delivery_latitude IS NULL OR (delivery_latitude >= -90 AND delivery_latitude <= 90)),
ADD CONSTRAINT chk_delivery_longitude CHECK (delivery_longitude IS NULL OR (delivery_longitude >= -180 AND delivery_longitude <= 180)),
ADD CONSTRAINT chk_notes_length CHECK (notes IS NULL OR LENGTH(notes) <= 500);

COMMENT ON TABLE core.shipments IS 'Shipments with delivery address and location tracking support';
