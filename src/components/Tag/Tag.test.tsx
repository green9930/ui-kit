import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Tag } from './Tag'
import '../../styles/tokens.css'

describe('Tag', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders its children in a span', () => {
    render(<Tag>React</Tag>)
    expect(screen.getByText('React')).toBeInTheDocument()
  })

  it('does not render a remove button when onRemove is omitted', () => {
    render(<Tag>React</Tag>)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('renders a remove button only when onRemove is provided', () => {
    render(<Tag onRemove={() => {}}>React</Tag>)
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it("gives the remove button an accessible name derived from a string label", () => {
    render(<Tag onRemove={() => {}}>React</Tag>)
    expect(screen.getByRole('button', { name: 'React 삭제' })).toBeInTheDocument()
  })

  it('falls back to a generic accessible name when children is not a plain string', () => {
    render(
      <Tag onRemove={() => {}}>
        <span>React</span>
      </Tag>,
    )
    expect(screen.getByRole('button', { name: '태그 삭제' })).toBeInTheDocument()
  })

  it('calls onRemove when the remove button is clicked', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<Tag onRemove={onRemove}>React</Tag>)
    await user.click(screen.getByRole('button'))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  it('is keyboard-reachable and activatable via Enter', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<Tag onRemove={onRemove}>React</Tag>)
    const button = screen.getByRole('button')
    button.focus()
    expect(button).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  it('does not bubble the remove click into a click handler on the Tag root', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    const onTagClick = vi.fn()
    render(
      <Tag onRemove={onRemove} onClick={onTagClick}>
        React
      </Tag>,
    )
    await user.click(screen.getByRole('button'))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onTagClick).not.toHaveBeenCalled()
  })

  it('disables the remove button and marks the tag disabled when isDisabled is set', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(
      <Tag onRemove={onRemove} isDisabled>
        React
      </Tag>,
    )
    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    await user.click(button)
    expect(onRemove).not.toHaveBeenCalled()
  })

  it('marks the tag root with data-disabled when isDisabled is set', () => {
    render(<Tag isDisabled>React</Tag>)
    expect(screen.getByText('React').closest('[data-disabled]')).not.toBeNull()
  })

  it('defaults to subtle / md / primary', () => {
    render(<Tag>React</Tag>)
    const tag = screen.getByText('React').closest('[data-variant]')
    expect(tag).toHaveAttribute('data-variant', 'subtle')
    expect(tag).toHaveAttribute('data-size', 'md')
    expect(tag).toHaveAttribute('data-scheme', 'primary')
  })

  it('marks isRound with a data attribute and applies full radius', () => {
    render(<Tag isRound>React</Tag>)
    const tag = screen.getByText('React').closest('[data-round]') as HTMLElement
    expect(tag).toHaveAttribute('data-round', 'true')
    expect(getComputedStyle(tag).borderRadius).toBe('var(--uikit-radius-full)')
  })

  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<Tag className="consumer-override">React</Tag>)
    const tag = screen.getByText('React').closest('.consumer-override') as HTMLElement
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { height: 999px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(tag).height).toBe('999px')
  })

  it('forwards ref to the span element', () => {
    const ref = createRef<HTMLSpanElement>()
    render(<Tag ref={ref}>React</Tag>)
    expect(ref.current).toBeInstanceOf(HTMLSpanElement)
  })
})
