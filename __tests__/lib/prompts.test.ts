import { describe, it, expect } from 'vitest'
import { buildSystemPrompt } from '@/lib/prompts'

describe('buildSystemPrompt', () => {
  it('returns a non-empty string', () => {
    const prompt = buildSystemPrompt('', '')
    expect(typeof prompt).toBe('string')
    expect(prompt.length).toBeGreaterThan(100)
  })

  it('includes recipe card HTML structure guidance', () => {
    const prompt = buildSystemPrompt('', '')
    expect(prompt).toContain('recipe-card')
    expect(prompt).toContain('recipe-card-title')
  })

  it('does NOT include dietary section when no allergies/restrictions', () => {
    const prompt = buildSystemPrompt('', '')
    expect(prompt).not.toContain('DIETARY REQUIREMENTS')
  })

  it('includes allergy information when provided', () => {
    const prompt = buildSystemPrompt('peanuts, shellfish', '')
    expect(prompt).toContain('DIETARY REQUIREMENTS')
    expect(prompt).toContain('peanuts, shellfish')
  })

  it('includes restrictions when provided', () => {
    const prompt = buildSystemPrompt('', 'vegan')
    expect(prompt).toContain('DIETARY REQUIREMENTS')
    expect(prompt).toContain('vegan')
  })

  it('includes both allergies and restrictions', () => {
    const prompt = buildSystemPrompt('gluten', 'kosher')
    expect(prompt).toContain('gluten')
    expect(prompt).toContain('kosher')
  })

  it('mentions difficulty levels', () => {
    const prompt = buildSystemPrompt('', '')
    expect(prompt).toContain('difficulty-easy')
    expect(prompt).toContain('difficulty-medium')
    expect(prompt).toContain('difficulty-hard')
  })
})
