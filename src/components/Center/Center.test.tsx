import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Center } from './Center'
import '../../styles/tokens.css'

describe('Center', () => {
  it('renders a div with its children', () => {
    render(<Center>내용</Center>)
    expect(screen.getByText('내용').tagName).toBe('DIV')
  })

  it('defaults to display flex (not inline)', () => {
    render(<Center>내용</Center>)
    const el = screen.getByText('내용')
    expect(el).not.toHaveAttribute('data-inline')
    expect(getComputedStyle(el).display).toBe('flex')
  })

  it('switches to inline-flex when inline is set', () => {
    render(<Center inline>내용</Center>)
    const el = screen.getByText('내용')
    expect(el).toHaveAttribute('data-inline', 'true')
    expect(getComputedStyle(el).display).toBe('inline-flex')
  })

  it('centers both axes', () => {
    render(<Center>내용</Center>)
    const el = screen.getByText('내용')
    expect(getComputedStyle(el).alignItems).toBe('center')
    expect(getComputedStyle(el).justifyContent).toBe('center')
  })

  it('renders <span> in place of the wrapper when asChild is set', () => {
    render(
      <Center asChild data-testid="span">
        <span>가운데</span>
      </Center>,
    )
    expect(screen.getByTestId('span').tagName).toBe('SPAN')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Center ref={ref}>내용</Center>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<Center className="extra">내용</Center>)
    expect(screen.getByText('내용').className).toMatch(/\bextra$/)
  })
})
