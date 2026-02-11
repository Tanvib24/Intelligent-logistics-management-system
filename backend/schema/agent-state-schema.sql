-- ============================================================================
-- Agent State Management - Database Schema
-- ============================================================================
-- This script creates tables for storing agent state, proposals, and audit logs
-- for the AI agents (Monitoring, Exception Resolution, Audit).
--
-- Prerequisites:
-- - PostgreSQL 14+
-- - Existing tracking schema
-- - Existing core schema with shipments, users tables
--
-- Usage:
--   psql -U postgres -d logistics_core1 -f agent-state-schema.sql
-- ============================================================================

-- ============================================================================
-- Table: tracking.agent_metrics
-- ============================================================================
-- Stores monitoring agent metrics for shipments including ETA, progress,
-- and delay status. Updated in real-time as location updates are received.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tracking.agent_metrics (
  metric_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES core.shipments(shipment_id) ON DELETE CASCADE,
  current_status VARCHAR(50) NOT NULL,
  estimated_delivery_time TIMESTAMP WITH TIME ZONE,
  progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  delay_status VARCHAR(20) DEFAULT 'on_time' CHECK (delay_status IN ('on_time', 'at_risk', 'delayed')),
  estimated_delay_minutes INTEGER DEFAULT 0 CHECK (estimated_delay_minutes >= 0),
  last_location_update TIMESTAMP WITH TIME ZONE,
  distance_remaining DECIMAL(10, 2) CHECK (distance_remaining IS NULL OR distance_remaining >= 0),
  time_remaining INTEGER CHECK (time_remaining IS NULL OR time_remaining >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for agent_metrics table
CREATE INDEX IF NOT EXISTS idx_agent_metrics_shipment ON tracking.agent_metrics(shipment_id);
CREATE INDEX IF NOT EXISTS idx_agent_metrics_status ON tracking.agent_metrics(delay_status);
CREATE INDEX IF NOT EXISTS idx_agent_metrics_updated ON tracking.agent_metrics(updated_at DESC);

-- Comments for agent_metrics table
COMMENT ON TABLE tracking.agent_metrics IS 'Monitoring agent metrics for shipment tracking and delay detection';
COMMENT ON COLUMN tracking.agent_metrics.current_status IS 'Current shipment status (created, assigned, in_transit, delivered)';
COMMENT ON COLUMN tracking.agent_metrics.delay_status IS 'Delay classification: on_time, at_risk, or delayed';
COMMENT ON COLUMN tracking.agent_metrics.estimated_delay_minutes IS 'Estimated delay in minutes from original ETA';
COMMENT ON COLUMN tracking.agent_metrics.distance_remaining IS 'Distance remaining to destination in kilometers';
COMMENT ON COLUMN tracking.agent_metrics.time_remaining IS 'Estimated time remaining to destination in minutes';

-- ============================================================================
-- Table: tracking.agent_proposals
-- ============================================================================
-- Stores exception resolution proposals created by the Exception Resolution Agent.
-- Proposals include reroutes, delivery reassignments, and other corrective actions.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tracking.agent_proposals (
  proposal_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_name VARCHAR(100) NOT NULL,
  proposal_type VARCHAR(50) NOT NULL,
  trigger_event_id VARCHAR(255) NOT NULL,
  trigger_event_type VARCHAR(100) NOT NULL,
  shipment_id UUID REFERENCES core.shipments(shipment_id) ON DELETE CASCADE,
  proposed_action JSONB NOT NULL,
  requires_approval BOOLEAN DEFAULT true,
  approval_role VARCHAR(50),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'expired')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  approved_by UUID REFERENCES core.users(user_id) ON DELETE SET NULL,
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT
);

-- Indexes for agent_proposals table
CREATE INDEX IF NOT EXISTS idx_agent_proposals_shipment ON tracking.agent_proposals(shipment_id);
CREATE INDEX IF NOT EXISTS idx_agent_proposals_status ON tracking.agent_proposals(status);
CREATE INDEX IF NOT EXISTS idx_agent_proposals_expires ON tracking.agent_proposals(expires_at);
CREATE INDEX IF NOT EXISTS idx_agent_proposals_created ON tracking.agent_proposals(created_at DESC);

-- Comments for agent_proposals table
COMMENT ON TABLE tracking.agent_proposals IS 'Exception resolution proposals created by AI agents';
COMMENT ON COLUMN tracking.agent_proposals.agent_name IS 'Name of the agent that created the proposal';
COMMENT ON COLUMN tracking.agent_proposals.proposal_type IS 'Type of proposal (reroute, reassign, etc.)';
COMMENT ON COLUMN tracking.agent_proposals.trigger_event_id IS 'ID of the event that triggered this proposal';
COMMENT ON COLUMN tracking.agent_proposals.proposed_action IS 'JSON object containing the proposed action details';
COMMENT ON COLUMN tracking.agent_proposals.requires_approval IS 'Whether the proposal requires human approval';
COMMENT ON COLUMN tracking.agent_proposals.status IS 'Current status: pending, approved, rejected, or expired';

-- ============================================================================
-- Table: tracking.audit_records
-- ============================================================================
-- Stores immutable audit logs for all system events. Created by the Audit Agent
-- for compliance, traceability, and forensic analysis.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tracking.audit_records (
  audit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id VARCHAR(255) NOT NULL UNIQUE,
  event_type VARCHAR(100) NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
  actor_user_id UUID REFERENCES core.users(user_id) ON DELETE SET NULL,
  actor_role VARCHAR(50),
  actor_msme_id UUID REFERENCES core.msmes(msme_id) ON DELETE SET NULL,
  actor_driver_id UUID REFERENCES core.drivers(driver_id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  affected_entities JSONB NOT NULL,
  event_payload JSONB NOT NULL,
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for audit_records table
CREATE INDEX IF NOT EXISTS idx_audit_records_event_type ON tracking.audit_records(event_type);
CREATE INDEX IF NOT EXISTS idx_audit_records_timestamp ON tracking.audit_records(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_records_actor_user ON tracking.audit_records(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_records_entities ON tracking.audit_records USING GIN(affected_entities);
CREATE INDEX IF NOT EXISTS idx_audit_records_recorded ON tracking.audit_records(recorded_at DESC);

-- Comments for audit_records table
COMMENT ON TABLE tracking.audit_records IS 'Immutable audit logs for all system events';
COMMENT ON COLUMN tracking.audit_records.event_id IS 'Unique identifier for the event (from event bus)';
COMMENT ON COLUMN tracking.audit_records.event_type IS 'Type of event (ShipmentCreated, TripStarted, etc.)';
COMMENT ON COLUMN tracking.audit_records.action IS 'Human-readable description of the action';
COMMENT ON COLUMN tracking.audit_records.affected_entities IS 'JSON array of entities affected by this event';
COMMENT ON COLUMN tracking.audit_records.event_payload IS 'Complete event payload for forensic analysis';

-- ============================================================================
-- Triggers
-- ============================================================================

-- Update updated_at timestamp on agent_metrics
CREATE OR REPLACE FUNCTION tracking.update_agent_metrics_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_agent_metrics_updated_at
  BEFORE UPDATE ON tracking.agent_metrics
  FOR EACH ROW
  EXECUTE FUNCTION tracking.update_agent_metrics_updated_at();

-- ============================================================================
-- Verification Queries
-- ============================================================================

-- Verify all tables were created
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'tracking' 
  AND table_name IN ('agent_metrics', 'agent_proposals', 'audit_records')
ORDER BY table_name;

-- Verify indexes were created
SELECT 
  schemaname,
  tablename,
  indexname
FROM pg_indexes
WHERE schemaname = 'tracking'
  AND tablename IN ('agent_metrics', 'agent_proposals', 'audit_records')
ORDER BY tablename, indexname;

-- Verify foreign key constraints
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'tracking'
  AND tc.table_name IN ('agent_metrics', 'agent_proposals', 'audit_records')
ORDER BY tc.table_name, kcu.column_name;

-- ============================================================================
-- Migration Complete
-- ============================================================================

SELECT 'Agent state schema created successfully!' AS status;
