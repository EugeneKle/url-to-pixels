import { onBeforeUnmount, onMounted, shallowRef } from 'vue'

/** Network Information API: Chromium only, not in TypeScript's DOM lib */
export interface NetworkInformationLike extends EventTarget {
  effectiveType?: string
  rtt?: number
  downlink?: number
  saveData?: boolean
  type?: string
}

export interface ConnectionSnapshot {
  online: boolean
  effectiveType?: string
  rtt?: number
  downlink?: number
  saveData?: boolean
  type?: string
}

function getConnection(): NetworkInformationLike | undefined {
  return (navigator as Navigator & { connection?: NetworkInformationLike }).connection
}

function snapshot(): ConnectionSnapshot {
  const connection = getConnection()
  return {
    online: navigator.onLine,
    effectiveType: connection?.effectiveType,
    rtt: connection?.rtt,
    downlink: connection?.downlink,
    saveData: connection?.saveData,
    type: connection?.type,
  }
}

export function useConnectionInfo() {
  const hasNetworkInformation = getConnection() !== undefined
  const info = shallowRef<ConnectionSnapshot>(snapshot())

  function update() {
    info.value = snapshot()
  }

  onMounted(() => {
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    getConnection()?.addEventListener('change', update)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('online', update)
    window.removeEventListener('offline', update)
    getConnection()?.removeEventListener('change', update)
  })

  return { hasNetworkInformation, info }
}
