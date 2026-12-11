[![npm version](https://badge.fury.io/js/react-native-better-awesome-gallery.svg)](https://badge.fury.io/js/react-native-better-awesome-gallery)

<div style="text-align: center;">
  <h1 align="center">React Native Better Awesome Gallery</h1>
  <h3 align="center">Photos gallery powered by Reanimated and react-native-gesture-handler</h3>
</div>

> Maintained fork of [react-native-awesome-gallery](https://github.com/pavelbabenko/react-native-awesome-gallery) by [Pavel Babenko](https://github.com/pavelbabenko) — updated for React Native 0.86+, Reanimated 4 and the New Architecture, with unit + E2E test coverage.

<table style='width:100%;'>
  <tr>
    <td><h4 align='center'>Basic usage</h4></td>
     <td><h4 align='center'>With toolbar</h4></td>
     <td><h4 align='center'>Loop</h4></td>
  </tr>
  <tr>
    <td><img width="100%" height="480" src="example-basic.gif" alt="Gallery basic usage"></td>
    <td><img width="100%" height="480" src="example-toolbar.gif" alt="Gallery with toolbar"></td>
    <td><img width="100%" height="480" src="example-loop.gif" alt="Gallery loop"></td>
  </tr>
 </table>

## Supported features

- Zoom to scale
- Double tap to scale
- Native iOS feeling (rubber effect, decay animation on pan gesture)
- RTL support
- Fully customizable
- Both orientations (portrait + landscape)
- Infinite list
- Overlays above each image that ignore its zoom and pan
- An extra end page after the last image (a map, a "see more" screen...)
- Supports both iOS and Android.

## Installation

> **_Note:_** Reanimated v3.2+ or v4 and react-native-gesture-handler v2+ are required. The library is tested against React Native 0.86 / Reanimated 4 / gesture-handler 3.

First you have to follow installation instructions of [Reanimated](https://docs.swmansion.com/react-native-reanimated/) and [react-native-gesture-handler](https://docs.swmansion.com/react-native-gesture-handler/)

```sh
npm i react-native-better-awesome-gallery
```

Expo is supported ([example app](./example) runs on Expo SDK 57). More information [here](https://docs.expo.dev/versions/latest/sdk/reanimated/)

## Usage

Check out an [example folder](./example) for example with Expo Image

```js
import Gallery from 'react-native-better-awesome-gallery';

// ...

const images = ['https://image1', 'https://image2'];

return (
  <Gallery
    data={images}
    onIndexChange={(newIndex) => {
      console.log(newIndex);
    }}
  />
);
```

### Overlay above each image

`renderOverlay` draws a component above each item, in the page but outside the
zoomed image: it follows the swipe between pages, not the zoom, the pan nor the
swipe to close of the image. Its wrapper fills the page with
`pointerEvents="box-none"`.

A swipe starting on the overlay pages and swipes to close like one starting on
the image, but the taps, double taps, long presses and pinches of the image
never see its touches: its touchables keep their taps. For its buttons, use the
touchables of `react-native-gesture-handler`: the swipe cancels their press,
while a React Native touchable can fire its press after a swipe on iOS.

```tsx
<Gallery
  data={images}
  renderOverlay={({ item, index }) => (
    <View pointerEvents="none" style={{ position: 'absolute', top: 16, left: 16 }}>
      <Text>{index + 1}</Text>
    </View>
  )}
/>
```

### End page

`renderEndPage` adds a page after the last item, swiped to like an image. Its
content is never zoomed: only the swipes between pages and the swipe to close
act on it, and `onTap`, `onDoubleTap` and `onLongPress` never fire on it.

- Its content is inside the pan that pages: content that pans on its own (a map,
  a scroll view) competes with it. Give it `endPageSwipeEdgeWidth`: the pan then
  starts only on that width at the leading edge of the end page, and the rest
  of its touches go to its content. With `loop`, the swipe from the end page to
  the first item must start there too. Keep it wider than the back gesture zone
  of Android (about 24 dp) and give the edge a button too, calling
  `ref.setIndex`.
- For its buttons, use the touchables of `react-native-gesture-handler`: a swipe
  that starts on a React Native touchable can also fire its press on iOS.

The end page has the index `data.length`: `onIndexChange` reports it,
`initialIndex` and `ref.setIndex` accept it, and with `loop` it sits between the
last item and the first one. `renderOverlay` is not called for it. It stays
shown when items are added or removed, and removing the end page while it is
shown moves the gallery to the last item. Compare the index with `data.length`
when rendering, rather than keeping whether the end page is shown in a state.

```tsx
const [index, setIndex] = useState(0);
const isEndPage = index === images.length;

<Gallery
  data={images}
  onIndexChange={setIndex}
  renderEndPage={({ width, height }) => (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <Text>You have seen all the photos</Text>
    </View>
  )}
/>
```

`renderItem`, `renderOverlay` and `renderEndPage` are render functions, called
for every page they draw: don't call hooks in them, render a component of yours
instead.

## Props

| Prop                             | Description                                                                                                                                                                     | Type                                                                                             | Default                                                                |
|----------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------|------------------------------------------------------------------------|
| data                             | Array of items to render                                                                                                                                                        | `T[]`                                                                                            | `undefined`                                                            |
| renderItem?                      | Callback func which can be used to render custom image component, e.g `FastImage`. NOTE: You have to call `setImageDimensions({width, height})` parameter after image is loaded | `(renderItemInfo: {item: T, index: number, setImageDimensions: Function}) => React.ReactElement` | `undefined`                                                            |
| renderOverlay?                   | Renders a component above each item, which ignores its zoom and pan. See [Overlay above each image](#overlay-above-each-image)                                                 | `(overlayInfo: {item: T, index: number}) => ReactElement \| null` | `undefined` |
| renderEndPage?                   | Renders an extra page after the last item, at index `data.length`. See [End page](#end-page)                                                                                    | `(endPageInfo: {index: number, width: number, height: number}) => ReactElement \| null` | `undefined` |
| endPageSwipeEdgeWidth?           | On the end page, the pan between pages starts only within this width from its leading edge, leaving the rest of the touches to its content. See [End page](#end-page)                | `number`                                                                                         | `undefined` (the whole page)                                           |
| keyExtractor?                    | Callback func which provides unique keys for items                                                                                                                              | `(item: T, index: number) => string or number`                                                   | Takes `id` or `key` or `_id` from `Item`, otherwise puts `Item` as key |
| initialIndex?                    | The initial image index                                                                                                                                                         | `number`                                                                                         | `0`                                                                    |
| onIndexChange?                   | Is called when index of active item is changed                                                                                                                                  | `(newIndex: number) => void`                                                                     | `undefined`                                                            |
| numToRender?                     | Amount of items rendered in gallery simultaneously                                                                                                                              | `number`                                                                                         | `5`                                                                    |
| emptySpaceWidth?                 | Width of empty space between items                                                                                                                                              | `number`                                                                                         | `30`                                                                   |
| doubleTapScale?                  | Image scale when double tap is fired                                                                                                                                            | `number`                                                                                         | `3`                                                                    |
| doubleTapInterval?               | Time in milliseconds between single and double tap events                                                                                                                       | `number`                                                                                         | `500`                                                                  |
| maxScale?                        | Maximum scale user can set with gesture                                                                                                                                         | `number`                                                                                         | `6`                                                                    |
| pinchEnabled?                    | Is pinch gesture enabled                                                                                                                                                        | `boolean`                                                                                        | `true`                                                                 |
| swipeEnabled?                    | Is pan gesture enabled                                                                                                                                                          | `boolean`                                                                                        | `true`                                                                 |
| doubleTapEnabled?                | Is double tap enabled                                                                                                                                                           | `boolean`                                                                                        | `true`                                                                 |
| disableTransitionOnScaledImage?  | Disables transition to next/previous image when scale > 1                                                                                                                       | `boolean`                                                                                        | `false`                                                                |
| hideAdjacentImagesOnScaledImage? | Hides next and previous images when scale > 1                                                                                                                                   | `boolean`                                                                                        | `false`                                                                |
| disableVerticalSwipe?            | Disables vertical swipe when scale == 1                                                                                                                                         | `boolean`                                                                                        | `false`                                                                |
| disableSwipeUp?                  | Disables swipe up when scale == 1                                                                                                                                               | `boolean`                                                                                        | `false`                                                                |
| swipeUpOffset?                   | With `onSwipeUp`: how far above its place the item stops after a swipe up, e.g. to show a panel under it. Without it, the item glides on | `number` | `undefined` |
| verticalPosition?                | Written with the vertical position of the item shown (0 at its place, negative above), to move something with it as it is swiped | `SharedValue<number>` | `undefined` |
| loop?                            | Allows user to swipe infinitely. Works with 2 pages or more, the end page included                                                                                                                   | `boolean`                                                                                        | `false`                                                                |
| onScaleChange?                   | Is called when scale is changed                                                                                                                                                 | `(scale: number) => void`                                                                        | `undefined`                                                            |
| onScaleChangeRange?              | Shows range of scale in which `onScaleChange` is called                                                                                                                         | `{start: number, end: number}`                                                                   | `undefined`                                                            |
| containerDimensions?             | Dimensions object for the View that wraps gallery.                                                                                                                              | `{width: number, height: number}`                                                                | value returned from `useWindowDimensions()` hook.                      |
| style?                           | Style of container                                                                                                                                                              | `ViewStyle`                                                                                      | `undefined`                                                            |

## Events

| Prop                                                             | Description                                                                                                                    | Type       |
|------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------|------------|
| onSwipeToClose()                                                 | Fired when user swiped to top/bottom                                                                                           | `Function` |
| onSwipeUp(index: number)                                         | Fired instead of `onSwipeToClose` when user swiped to top, with the index of the page swiped, e.g. to open its details. The item glides up, half out of view at most, and stays there: call `ref.reset(true, index)` to bring it back | `Function` |
| onSwipeUpEnd(index: number)                                      | Fired when an item left swiped up is back at its place after a pan: pulled down, a raised item goes back instead of closing | `Function` |
| onTranslationYChange(translationY: number, shouldClose: boolean) | `'worklet';` Fired when user is swiping vertically to close the gallery                                                        | `Worklet`  |
| onTap()                                                          | Fired when user tap on image                                                                                                   | `Function` |
| onDoubleTap(toScale: number)                                     | Fired when user double tap on image                                                                                            | `Function` |
| onLongPress()                                                    | Fired when long press is detected                                                                                              | `Function` |
| onScaleStart(scale: number)                                      | Fired when pinch gesture starts                                                                                                | `Function` |
| onScaleEnd(scale: number)                                        | Fired when pinch gesture ends. Use case: add haptic feedback when user finished gesture with `scale > maxScale` or `scale < 1` | `Function` |
| onPanStart()                                                     | Fired when pan gesture starts                                                                                                  | `Function` |

## Methods

```js
import Gallery, { GalleryRef } from 'react-native-better-awesome-gallery';

// ...

const ref = useRef<GalleryRef>(null);
```

| Prop     | Description               | Type                                             |
|----------|---------------------------|--------------------------------------------------|
| setIndex | Sets active index         | `(newIndex: number, animated?: boolean) => void` |
| reset    | Resets scale, translation of every item, or of the item at index | `(animated?: boolean, index?: number) => void`                   |

## Credits

Original library by [Pavel Babenko](https://github.com/pavelbabenko) — this
package is a fork of
[pavelbabenko/react-native-awesome-gallery](https://github.com/pavelbabenko/react-native-awesome-gallery).

## License

MIT
