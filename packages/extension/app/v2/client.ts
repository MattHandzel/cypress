import { client } from '@packages/socket/lib/browser'

export const connect = (host: string, path: string, extraOpts: any = {}) => {
  return client(host, {
    path,
    transports: ['websocket'],
    ...extraOpts,
  })
}
