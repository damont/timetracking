import { describe, it, expect, vi, beforeEach } from 'vitest'

describe('ApiClient', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.resetModules()
  })

  it('includes auth header when token exists', async () => {
    localStorage.setItem('token', 'test-token')
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ data: 'test' }),
    })
    vi.stubGlobal('fetch', mockFetch)

    const { api } = await import('./client')
    await api.get('/api/test')

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/test',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
      }),
    )
  })

  it('omits auth header when no token', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({}),
    })
    vi.stubGlobal('fetch', mockFetch)

    const { api } = await import('./client')
    await api.get('/api/test')

    const headers = mockFetch.mock.calls[0][1].headers
    expect(headers.Authorization).toBeUndefined()
  })

  it('clears token and throws ApiError on 401', async () => {
    localStorage.setItem('token', 'expired-token')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }))

    const { api, ApiError } = await import('./client')
    await expect(api.get('/api/test')).rejects.toThrow('Unauthorized')
    await expect(api.get('/api/test')).rejects.toBeInstanceOf(ApiError)
    expect(localStorage.getItem('token')).toBeNull()
  })

  it('surfaces the backend detail string on error responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: () => Promise.resolve({ detail: 'email_not_verified' }),
    }))
    const { api, ApiError } = await import('./client')
    try {
      await api.post('/api/auth/login', { email: 'a', password: 'b' })
      throw new Error('should have thrown')
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError)
      expect((err as InstanceType<typeof ApiError>).status).toBe(403)
      expect((err as Error).message).toBe('email_not_verified')
    }
  })

  it('returns undefined for 204 responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 204 }))
    const { api } = await import('./client')
    await expect(api.delete('/api/test/1')).resolves.toBeUndefined()
  })

  it('serializes the body on POST', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () => Promise.resolve({ id: '1' }),
    })
    vi.stubGlobal('fetch', mockFetch)
    const { api } = await import('./client')
    await api.post('/api/things', { name: 'x' })
    expect(mockFetch.mock.calls[0][1].body).toBe(JSON.stringify({ name: 'x' }))
  })
})
