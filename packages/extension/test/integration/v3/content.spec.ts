import { describe, expect, beforeAll, it, vi } from 'vitest'

describe('app/v3/content', () => {
  let port
  let chrome
  let window

  beforeAll(async () => {
    port = {
      onMessage: {
        addListener: vi.fn(),
      },
      postMessage: vi.fn(),
    }

    chrome = {
      runtime: {
        connect: vi.fn().mockReturnValue(port),
      },
    }

    global.chrome = chrome

    window = {
      addEventListener: vi.fn(),
      postMessage: vi.fn(),
    },

    global.window = window
  })

  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
  })

  it('adds window message listener and port onMessage listener', async () => {
    await vi.importActual('../../../app/v3/content')
    expect(window.addEventListener).toHaveBeenCalledWith('message', expect.any(Function))
    expect(port.onMessage.addListener).toHaveBeenCalledWith(expect.any(Function))
  })

  describe('messages from window (i.e Cypress)', () => {
    describe('on cypress:extension:activate:main:tab', () => {
      const data = { message: 'cypress:extension:activate:main:tab' }

      it('posts message to port', async () => {
        window.addEventListener.mockImplementation((event, callback) => callback({ data, source: window }))

        await vi.importActual('../../../app/v3/content')

        expect(port.postMessage).toHaveBeenCalledWith({
          message: 'activate:main:tab',
        })
      })

      it('is a noop if source is not the same window', async () => {
        window.addEventListener.mockImplementation((event, callback) => callback({ data, source: {} }))
        await vi.importActual('../../../app/v3/content')

        expect(port.postMessage).not.toHaveBeenCalled()
      })
    })

    describe('on cypress:extension:url:changed', () => {
      const data = { message: 'cypress:extension:url:changed', url: 'the://url' }

      it('posts message to port', async () => {
        window.addEventListener.mockImplementation((event, callback) => callback({ data, source: window }))
        await vi.importActual('../../../app/v3/content')

        expect(port.postMessage).toHaveBeenCalledWith({
          message: 'url:changed',
          url: data.url,
        })
      })

      it('is a noop if source is not the same window', async () => {
        window.addEventListener.mockImplementation((event, callback) => callback({ data, source: {} }))
        await vi.importActual('../../../app/v3/content')

        expect(port.postMessage).not.toHaveBeenCalled()
      })
    })

    it('is a noop if message is not supported', async () => {
      const data = { message: 'unsupported' }

      window.addEventListener.mockImplementation((event, callback) => callback({ data, source: window }))
      await vi.importActual('../../../app/v3/content')

      expect(port.postMessage).not.toHaveBeenCalled()
    })
  })

  describe('messages from port (i.e. service worker)', () => {
    describe('on main:tab:activated', () => {
      it('posts message to window', async () => {
        port.onMessage.addListener.mockImplementation((callback) => callback({ message: 'main:tab:activated' }))
        await vi.importActual('../../../app/v3/content')

        expect(window.postMessage).toHaveBeenCalledWith({ message: 'cypress:extension:main:tab:activated' }, '*')
      })
    })

    it('is a noop if message is not main:tab:activated', async () => {
      const data = { message: 'unsupported' }

      port.onMessage.addListener.mockImplementation((callback) => callback({ data, source: window }))
      await vi.importActual('../../../app/v3/content')

      expect(window.postMessage).not.toHaveBeenCalled()
    })
  })
})
