# System Architecture

## Architecture Overview
A single web platform with multiple roles, powered by an event-driven backend and intelligent agents.

## Core Layers
1. Frontend (Role-Based Dashboards)
2. Backend API Layer
3. Event Bus
4. Agent Layer
5. Security & Audit Layer

## Frontend
- One web dashboard
- Role-based views (Seller, Buyer, Driver, Admin, Super Admin)

## Backend
- Handles orders, inventory, shipments, billing
- Emits events after every important action

## Event Bus
- Central nervous system
- All agents listen to events
- No direct agent-to-agent calls

## Agents (Phase 1)
- Monitoring Agent
- Routing Agent
- Exception Resolution Agent
- Stock In / Stock Out Agent
- Communication Agent
- Audit Agent

## Security
- Role-Based Access Control (RBAC)
- Least privilege principle
- Immutable audit trail

## Why Event-Driven?
- Real-time visibility
- Loose coupling
- Easy scalability
- Clean auditability
