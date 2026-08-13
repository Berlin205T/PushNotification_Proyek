export type PromiseQueue = {
    enqueue: <T>(asyncTask: () => Promise<T>, options?: { purpose?: string, onError?: (error: unknown) => void}) => Promise<T>
}

const createPromiseQueue = (): PromiseQueue => {
    let promiseChainTail: Promise<void> = Promise.resolve()

    const enqueue: PromiseQueue['enqueue'] = (asyncTask, options) => {
        const purpose = options?.purpose || 'unspecified purpose'
        const onError = options?.onError || ((err) => {})

        const newPromise = promiseChainTail.then(() => asyncTask())

        const nextInChain = newPromise.catch(e => {
            try {
                onError(e)
            } catch (err) {
                console.error('[PromiseQueue] callback onError for keperluan', purpose, 'gagal dieksekusi:', err)
            }
        })

        promiseChainTail = nextInChain.then(() => {})
        return newPromise
    }

    return { enqueue }
}

export default createPromiseQueue