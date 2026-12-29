import { useEffect, useRef, useState, useCallback } from 'react'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

/**
 * useQueueSocket — subscribes to real-time updates for a queue.
 *
 * Channels:
 *  /topic/queue/{queueId}        → queue-level stats for all users
 *  /user/queue/token-update      → personal token updates (requires auth)
 *
 * @param {number|null} queueId   - queue to subscribe to (or null)
 * @param {string|null} userEmail - logged-in user email for personal updates
 * @param {function} onQueueUpdate  - callback(queueUpdate)
 * @param {function} onTokenUpdate  - callback(tokenUpdate)
 */
export function useQueueSocket({ queueId, onQueueUpdate, onTokenUpdate }) {
  const clientRef  = useRef(null)
  const [connected, setConnected] = useState(false)

  const connect = useCallback(() => {
    const token = localStorage.getItem('qw_token')
    const wsUrl  = `${window.location.protocol}//${window.location.host}/ws`

    const client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 3000,

      onConnect: () => {
        setConnected(true)

        // Subscribe to queue-level updates
        if (queueId) {
          client.subscribe(`/topic/queue/${queueId}`, msg => {
            try {
              const data = JSON.parse(msg.body)
              onQueueUpdate?.(data)
            } catch (e) { /* ignore malformed */ }
          })
        }

        // Subscribe to personal token updates (only when authenticated)
        if (token) {
          client.subscribe('/user/queue/token-update', msg => {
            try {
              const data = JSON.parse(msg.body)
              onTokenUpdate?.(data)
            } catch (e) { /* ignore */ }
          })
        }
      },

      onDisconnect: () => setConnected(false),
      onStompError:  frame => console.error('STOMP error:', frame),
    })

    client.activate()
    clientRef.current = client
  }, [queueId, onQueueUpdate, onTokenUpdate])

  useEffect(() => {
    connect()
    return () => {
      clientRef.current?.deactivate()
    }
  }, [connect])

  return { connected }
}
