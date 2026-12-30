/**
 * Arte do jogo desfocada para usar de fundo. Usa a versão pequena da imagem do IGDB:
 * como ela fica desfocada não faz diferença na tela, e pesa bem menos.
 * O elemento de fora precisa ter `relative` e `overflow-hidden`.
 */
function BlurredArt({ src, className = "" }: { src: string, className?: string }) {
    const small = src.replace(/\/t_(720p|1080p|cover_big)\//, "/t_screenshot_med/")
    return (
        <img
            src={small}
            alt=""
            aria-hidden
            className={`pointer-events-none absolute inset-0 size-full scale-125 object-cover blur-2xl saturate-150 ${className}`}
        />
    )
}

export default BlurredArt
