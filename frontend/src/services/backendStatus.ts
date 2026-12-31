import { useSyncExternalStore } from "react"

/*
  Guarda se o backend está respondendo. Quem atualiza é o request() de gameServices:
  não existe verificação periódica enquanto está tudo bem.
*/
let online = true
const listeners = new Set<() => void>()

export function setBackendOnline(value: boolean) {
    if (value === online) return
    online = value
    listeners.forEach(notify => notify())
}

function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
}

/** true/false na tela. Como dependência de um useEffect, faz a busca se repetir quando o backend volta. */
export function useBackendOnline() {
    return useSyncExternalStore(subscribe, () => online)
}
