import { describe, expect, it } from 'vitest'
import { agentSkill } from './agentSkill'

const sample = {
  appName: 'demo',
  baseUrl: 'https://demo.example.com',
  description: 'demo is a placeholder.',
  dataModel: 'There is one Thing.',
  capabilities: ['do a thing'],
}

describe('agentSkill template', () => {
  it('uses <base> placeholders in discovery URLs (not the literal base)', () => {
    const md = agentSkill(sample)
    expect(md).toContain('<base>/api/openapi.json')
    expect(md).toContain('<base>/api/agent')
  })

  it('strips a trailing slash from baseUrl in any literal mention', () => {
    const md = agentSkill({ ...sample, baseUrl: 'https://demo.example.com/' })
    expect(md).not.toContain('https://demo.example.com//')
  })

  it('does not list any specific endpoint path', () => {
    const md = agentSkill(sample)
    expect(md).not.toMatch(/\/api\/(stocks|things|tasks|users|time-entries)\b/)
  })

  it('does not embed any token-shaped value', () => {
    const md = agentSkill(sample)
    expect(md).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}/)
  })

  it('tells the agent what to ask the operator for', () => {
    const md = agentSkill(sample)
    expect(md).toContain('What you need before you can call anything')
    expect(md).toMatch(/ask the operator/i)
    expect(md).toContain('Authorization: Bearer')
  })

  it('includes the failure-modes table', () => {
    const md = agentSkill(sample)
    expect(md).toContain('| 401 |')
    expect(md).toContain('| 422 |')
  })
})
