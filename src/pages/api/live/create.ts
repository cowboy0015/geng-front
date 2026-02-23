import type { NextApiRequest, NextApiResponse } from 'next'
import axios from 'axios'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' })
  }

  // const backendHost = process.env.NEXT_PUBLIC_LIVE_HOST || 'http://127.0.0.1:3322'
    const backendHost = 'https://api.geng.one/act'
  try {
    const resp = await axios.post(`${backendHost}/api/live/create`, req.body)
    
    return res.status(200).json(resp.data)
  } catch (e: any) {
    return res.status(500).json({
      message: e.message ?? 'Create failed',
      code: 1,
    })
  }
}
