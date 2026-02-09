import { EventEmitter } from 'events';
import { SystemEvent } from '../types/events';

// Simple in-memory event bus for Phase-1
// In production, this would be replaced with RabbitMQ, Kafka, or similar
class EventBus extends EventEmitter {
  private static instance: EventBus;

  private constructor() {
    super();
    this.setMaxListeners(100); // Allow many agents to subscribe
  }

  public static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  public publish(event: SystemEvent): void {
    console.log(`[EventBus] Publishing event: ${event.eventType} (${event.eventId})`);
    
    // Emit to specific event type subscribers
    this.emit(event.eventType, event);
    
    // Emit to universal subscribers (e.g., Audit Agent)
    this.emit('*', event);
  }

  public subscribe(eventType: string, handler: (event: SystemEvent) => void): void {
    console.log(`[EventBus] Subscribing to event type: ${eventType}`);
    this.on(eventType, handler);
  }

  public subscribeAll(handler: (event: SystemEvent) => void): void {
    console.log(`[EventBus] Subscribing to all events`);
    this.on('*', handler);
  }

  public unsubscribe(eventType: string, handler: (event: SystemEvent) => void): void {
    this.off(eventType, handler);
  }
}

export const eventBus = EventBus.getInstance();
