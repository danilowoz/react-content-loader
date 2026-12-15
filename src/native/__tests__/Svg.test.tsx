import * as React from 'react'
import Svg, { ClipPath, LinearGradient, Stop } from 'react-native-svg'
import * as renderer from 'react-test-renderer'

import ContentLoader, { Rect } from '..'
import NativeSvg from '../Svg'

interface IPredicateArgs {
  type: any
  props: any
}

jest.useFakeTimers()

describe('Svg', () => {
  it('uses numeric native interpolation while preserving the percentage sweep', () => {
    const svg = new NativeSvg({ animate: false })
    const interpolate = jest.spyOn(svg.animatedValue, 'interpolate')
    svg.render()

    expect(interpolate.mock.calls).toEqual([
      [{ extrapolate: 'clamp', inputRange: [-1, 2], outputRange: [-1, 1] }],
      [{ extrapolate: 'clamp', inputRange: [-1, 2], outputRange: [0, 2] }],
    ])
    const [x1, x2] = interpolate.mock.results.map(result => result.value)
    for (const value of [x1, x2]) {
      const config = value.__getNativeConfig()
      expect(
        config.outputRange.every(output => typeof output === 'number')
      ).toBe(true)
    }

    for (const position of [-2, -1, 0, 0.5, 1, 2, 3]) {
      svg.animatedValue.setValue(position)
      const progress = Math.max(0, Math.min(1, (position + 1) / 3))
      // A numeric coordinate of 1 equals 100% in objectBoundingBox units.
      expect(x1.__getValue()).toBeCloseTo((-100 + 200 * progress) / 100)
      expect(x2.__getValue()).toBeCloseTo((200 * progress) / 100)
    }
    interpolate.mockRestore()
  })

  const wrapper = renderer.create(<ContentLoader animate={false} />).root
  const predicateRectClipPath = ({ type, props }: IPredicateArgs) =>
    type === 'Rect' && props.clipPath
  const partsOfComponent = {
    allLinearGradient: wrapper.findAllByType(LinearGradient),
    allRectClipPath: wrapper.findAll(predicateRectClipPath),
    allStops: wrapper.findAllByType(Stop),
    clipPath: wrapper.findByType(ClipPath),
    linearGradient: wrapper.findByType(LinearGradient),
    rectClipPath: wrapper.find(predicateRectClipPath),
    svg: wrapper.findByType(Svg),
  }

  describe('it has basic elements necessary to work ', () => {
    it('has a `rect` with `clipPath`', () => {
      const { allRectClipPath } = partsOfComponent

      expect(allRectClipPath.length).toBe(1)
    })

    it('has a `linearGradient`', () => {
      const { allLinearGradient } = partsOfComponent

      expect(allLinearGradient.length).toBe(1)
    })

    it('has three `stop`', () => {
      const { allStops } = partsOfComponent

      expect(allStops.length).toBe(3)
    })

    it('has `stop` inside the `linearGradient`', () => {
      const { linearGradient } = partsOfComponent
      const stopsIntoLinearGradient = linearGradient.findAllByType(Stop)

      expect(stopsIntoLinearGradient.length).toBe(3)
    })
  })

  describe('unique key', () => {
    it('render two components with different ids', () => {
      // Wrapper
      const { clipPath, linearGradient } = partsOfComponent

      // Another component
      const anotherComp = renderer.create(<ContentLoader animate={false} />)
        .root
      const anotherClipPath = anotherComp.findByType(ClipPath)
      const anotherLinearGradient = anotherComp.findByType(LinearGradient)

      expect(clipPath.props.id).not.toBe(anotherClipPath.props.id)
      expect(linearGradient.props.id).not.toBe(anotherLinearGradient.props.id)
    })

    it('clipPath id and rect clipPath url are the same', () => {
      const { clipPath, rectClipPath } = partsOfComponent

      expect(rectClipPath.props.clipPath).toBe(`url(#${clipPath.props.id})`)
    })

    it('linearGradient id and rect clipPath fill are the same', () => {
      const { linearGradient, rectClipPath } = partsOfComponent

      expect(rectClipPath.props.fill).toBe(`url(#${linearGradient.props.id})`)
    })
  })

  describe('beforeMask', () => {
    it('beforeMask is used', () => {
      const wrapperWithBeforeMask = renderer.create(
        <ContentLoader beforeMask={<Rect x="123" />} />
      ).root

      const beforeMask = wrapperWithBeforeMask.findByProps({
        x: '123',
      })

      expect(beforeMask.props.x).toBe('123')
    })

    it('beforeMask should be a JSX Element', () => {
      const wrapperWithBeforeMask = renderer.create(
        // @ts-ignore
        <ContentLoader beforeMask={() => <Rect x="123" />} />
      ).root

      expect(() => {
        wrapperWithBeforeMask.findByProps({
          x: '123',
        })
      }).toThrow('No instances found with props: {"x":"123"}')
    })
  })
})
