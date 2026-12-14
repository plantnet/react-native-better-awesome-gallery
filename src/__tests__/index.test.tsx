import React from 'react';
import { Text } from 'react-native';
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import { State } from 'react-native-gesture-handler';
import {
  fireGestureHandler,
  getByGestureTestId,
} from 'react-native-gesture-handler/jest-utils';
import { makeMutable } from 'react-native-reanimated';
import Gallery, { snapPoint, useVector } from '../index';
import type {
  GalleryRef,
  RenderEndPageInfo,
  RenderItemInfo,
  RenderOverlayInfo,
} from '../index';

const renderTextItem = ({ item, index }: RenderItemInfo<string>) => (
  <Text testID={`item-${index}`}>{item}</Text>
);

const renderTextOverlay = ({ item, index }: RenderOverlayInfo<string>) => (
  <Text testID={`overlay-${index}`}>{`overlay ${item}`}</Text>
);

const renderTextEndPage = ({ index, width, height }: RenderEndPageInfo) => (
  <Text testID="end-page">{`end ${index} ${width}x${height}`}</Text>
);

const makeData = (length: number) =>
  Array.from({ length }, (_, i) => `https://example.com/image-${i}.jpg`);

describe('snapPoint', () => {
  it('snaps to the nearest point with no velocity', () => {
    expect(snapPoint(12, 0, [0, 10, 20])).toBe(10);
    expect(snapPoint(4, 0, [0, 10, 20])).toBe(0);
  });

  it('takes velocity into account', () => {
    // 12 + 0.25 * 40 = 22 -> nearest is 20
    expect(snapPoint(12, 40, [0, 10, 20])).toBe(20);
    // 12 - 0.25 * 40 = 2 -> nearest is 0
    expect(snapPoint(12, -40, [0, 10, 20])).toBe(0);
  });

  it('works with a single point', () => {
    expect(snapPoint(999, 1000, [42])).toBe(42);
  });
});

describe('useVector', () => {
  it('initializes both axes with the same value by default', async () => {
    const { result } = await renderHook(() => useVector(5));
    expect(result.current.x.value).toBe(5);
    expect(result.current.y.value).toBe(5);
  });

  it('initializes axes independently when y is provided', async () => {
    const { result } = await renderHook(() => useVector(1, 2));
    expect(result.current.x.value).toBe(1);
    expect(result.current.y.value).toBe(2);
  });

  it('defaults to 0', async () => {
    const { result } = await renderHook(() => useVector());
    expect(result.current.x.value).toBe(0);
    expect(result.current.y.value).toBe(0);
  });
});

describe('Gallery', () => {
  it('renders the default image item for string data', async () => {
    const { container } = await render(<Gallery data={makeData(1)} />);
    const images = container.queryAll((i) => i.type === 'Image');
    expect(images).toHaveLength(1);
    expect(images[0].props.source).toEqual({
      uri: 'https://example.com/image-0.jpg',
    });
  });

  it('updates image dimensions from the default item onLoad', async () => {
    const { container } = await render(<Gallery data={makeData(1)} />);
    const image = container.queryAll((i) => i.type === 'Image')[0];
    await act(() => {
      image.props.onLoad({
        nativeEvent: { source: { width: 800, height: 600 } },
      });
    });
  });

  it('renders a custom renderItem', async () => {
    await render(<Gallery data={makeData(1)} renderItem={renderTextItem} />);
    expect(screen.getByTestId('item-0')).toBeTruthy();
    expect(screen.getByText('https://example.com/image-0.jpg')).toBeTruthy();
  });

  it('only mounts items inside the numToRender window', async () => {
    await render(
      <Gallery
        data={makeData(10)}
        numToRender={3}
        renderItem={renderTextItem}
      />
    );
    expect(screen.getByTestId('item-0')).toBeTruthy();
    expect(screen.getByTestId('item-1')).toBeTruthy();
    expect(screen.queryByTestId('item-2')).toBeNull();
    expect(screen.queryByTestId('item-9')).toBeNull();
  });

  it('centers the window around initialIndex', async () => {
    await render(
      <Gallery
        data={makeData(10)}
        initialIndex={5}
        numToRender={3}
        renderItem={renderTextItem}
      />
    );
    expect(screen.getByTestId('item-4')).toBeTruthy();
    expect(screen.getByTestId('item-5')).toBeTruthy();
    expect(screen.getByTestId('item-6')).toBeTruthy();
    expect(screen.queryByTestId('item-3')).toBeNull();
    expect(screen.queryByTestId('item-7')).toBeNull();
  });

  it('mounts the wrap-around neighbour when loop is enabled', async () => {
    await render(
      <Gallery
        data={makeData(5)}
        numToRender={3}
        loop
        renderItem={renderTextItem}
      />
    );
    // with loop, the last item is the previous neighbour of index 0
    expect(screen.getByTestId('item-0')).toBeTruthy();
    expect(screen.getByTestId('item-1')).toBeTruthy();
    expect(screen.getByTestId('item-4')).toBeTruthy();
    expect(screen.queryByTestId('item-2')).toBeNull();
  });

  it('uses keyExtractor when provided', async () => {
    const data = [
      { uri: 'https://example.com/a.jpg' },
      { uri: 'https://example.com/b.jpg' },
    ];
    const keyExtractor = jest.fn((item: { uri: string }) => item.uri);
    await render(
      <Gallery
        data={data}
        keyExtractor={keyExtractor}
        renderItem={({ index }) => <Text testID={`item-${index}`}>item</Text>}
      />
    );
    expect(keyExtractor).toHaveBeenCalledWith(data[0], 0);
    expect(keyExtractor).toHaveBeenCalledWith(data[1], 1);
  });

  it('moves the window and reports the index on ref.setIndex', async () => {
    const onIndexChange = jest.fn();
    const ref = React.createRef<GalleryRef>();
    await render(
      <Gallery
        ref={ref}
        data={makeData(10)}
        numToRender={3}
        onIndexChange={onIndexChange}
        renderItem={renderTextItem}
      />
    );

    await act(() => {
      ref.current?.setIndex(5);
    });

    expect(screen.getByTestId('item-5')).toBeTruthy();
    expect(screen.queryByTestId('item-0')).toBeNull();
    await waitFor(() => expect(onIndexChange).toHaveBeenCalledWith(5));
  });

  it('resets a single item on ref.reset with an index', async () => {
    const ref = React.createRef<GalleryRef>();
    await render(
      <Gallery ref={ref} data={makeData(3)} renderItem={renderTextItem} />
    );
    await act(() => {
      ref.current?.reset(true, 1);
      ref.current?.reset(false, 5);
    });
    expect(screen.getByTestId('item-1')).toBeTruthy();
  });

  it('supports animated setIndex and reset without crashing', async () => {
    const ref = React.createRef<GalleryRef>();
    await render(
      <Gallery ref={ref} data={makeData(4)} renderItem={renderTextItem} />
    );

    await act(() => {
      ref.current?.setIndex(2, true);
    });
    expect(screen.getByTestId('item-2')).toBeTruthy();

    await act(() => {
      ref.current?.reset();
      ref.current?.reset(true);
    });
  });

  it('clamps the index when data shrinks', async () => {
    const { rerender } = await render(
      <Gallery
        data={makeData(5)}
        initialIndex={4}
        numToRender={3}
        renderItem={renderTextItem}
      />
    );
    expect(screen.getByTestId('item-4')).toBeTruthy();

    await rerender(
      <Gallery data={makeData(2)} numToRender={3} renderItem={renderTextItem} />
    );
    expect(screen.getByTestId('item-1')).toBeTruthy();
    expect(screen.queryByTestId('item-4')).toBeNull();
  });

  it('respects containerDimensions', async () => {
    await render(
      <Gallery
        data={makeData(2)}
        containerDimensions={{ width: 320, height: 480 }}
        renderItem={renderTextItem}
      />
    );
    expect(screen.getByTestId('item-0')).toBeTruthy();
  });
});

describe('Gallery renderOverlay', () => {
  it('renders an overlay for each mounted item', async () => {
    await render(
      <Gallery
        data={makeData(10)}
        numToRender={3}
        renderItem={renderTextItem}
        renderOverlay={renderTextOverlay}
      />
    );
    expect(
      screen.getByText('overlay https://example.com/image-0.jpg')
    ).toBeTruthy();
    expect(screen.getByTestId('overlay-1')).toBeTruthy();
    expect(screen.queryByTestId('overlay-2')).toBeNull();
  });

  it('keeps the overlay out of the zoomed view of its item', async () => {
    await render(
      <Gallery
        data={makeData(1)}
        renderItem={renderTextItem}
        renderOverlay={renderTextOverlay}
      />
    );
    // The parent of the item is the view scaled and translated by the gestures
    const zoomedView = screen.getByTestId('item-0').parent!;
    expect(within(zoomedView).queryByTestId('overlay-0')).toBeNull();
    // Its own wrapper lets the touches through to the page
    const overlayWrapper = screen.getByTestId('overlay-0').parent!;
    expect(overlayWrapper.props.pointerEvents).toBe('box-none');
    // Out of the taps of the page, so that its touchables keep theirs
    expect(within(zoomedView.parent!).queryByTestId('overlay-0')).toBeNull();
  });

  it('pages with a swipe starting on the overlay', async () => {
    const onIndexChange = jest.fn();
    await render(
      <Gallery
        data={makeData(3)}
        containerDimensions={{ width: 300, height: 600 }}
        onIndexChange={onIndexChange}
        renderItem={renderTextItem}
        renderOverlay={renderTextOverlay}
      />
    );
    await act(() => {
      fireGestureHandler(getByGestureTestId('gallery-overlay-pan-0'), [
        { state: State.BEGAN, translationX: 0, velocityX: 0 },
        { state: State.ACTIVE, translationX: -25 },
        { translationX: -125 },
        { translationX: -250, velocityX: -1000 },
        { state: State.END, translationX: -250, velocityX: -1000 },
      ]);
    });
    await waitFor(() => expect(onIndexChange).toHaveBeenLastCalledWith(1));
  });

  const swipeVertically = (translationY: number) =>
    fireGestureHandler(getByGestureTestId('gallery-overlay-pan-0'), [
      { state: State.BEGAN, translationY: 0, velocityY: 0 },
      {
        state: State.ACTIVE,
        translationY: translationY / 10,
        velocityY: translationY * 4,
      },
      { translationY: translationY / 2, velocityY: translationY * 4 },
      { translationY, velocityY: translationY * 4 },
      { state: State.END, translationY, velocityY: translationY * 4 },
    ]);

  const renderSwipeableGallery = (callbacks: {
    onSwipeToClose?: () => void;
    onSwipeUp?: () => void;
  }) =>
    render(
      <Gallery
        data={makeData(3)}
        containerDimensions={{ width: 300, height: 600 }}
        renderItem={renderTextItem}
        renderOverlay={renderTextOverlay}
        {...callbacks}
      />
    );

  it('calls onSwipeUp, not onSwipeToClose, on a swipe up', async () => {
    const onSwipeToClose = jest.fn();
    const onSwipeUp = jest.fn();
    await renderSwipeableGallery({ onSwipeToClose, onSwipeUp });
    await act(() => swipeVertically(-300));
    await waitFor(() => expect(onSwipeUp).toHaveBeenCalledWith(0));
    expect(onSwipeToClose).not.toHaveBeenCalled();
  });

  it('stays on its page after a diagonal swipe up', async () => {
    const onSwipeUp = jest.fn();
    const onIndexChange = jest.fn();
    await render(
      <Gallery
        data={makeData(3)}
        containerDimensions={{ width: 300, height: 600 }}
        renderItem={renderTextItem}
        renderOverlay={renderTextOverlay}
        onSwipeUp={onSwipeUp}
        onIndexChange={onIndexChange}
      />
    );
    await act(() =>
      fireGestureHandler(getByGestureTestId('gallery-overlay-pan-0'), [
        {
          state: State.BEGAN,
          translationX: 0,
          translationY: 0,
          velocityX: 0,
          velocityY: 0,
        },
        {
          state: State.ACTIVE,
          translationX: -10,
          translationY: -30,
          velocityX: -1500,
          velocityY: -2000,
        },
        {
          translationX: -60,
          translationY: -150,
          velocityX: -1500,
          velocityY: -2000,
        },
        {
          translationX: -100,
          translationY: -300,
          velocityX: -1500,
          velocityY: -2000,
        },
        {
          state: State.END,
          translationX: -100,
          translationY: -300,
          velocityX: -1500,
          velocityY: -2000,
        },
      ])
    );
    await waitFor(() => expect(onSwipeUp).toHaveBeenCalledWith(0));
    expect(onIndexChange).not.toHaveBeenCalledWith(1);
  });

  it('reports the vertical position of the item shown', async () => {
    const verticalPosition = makeMutable(0);
    const onSwipeUp = jest.fn();
    await render(
      <Gallery
        data={makeData(3)}
        containerDimensions={{ width: 300, height: 600 }}
        renderItem={renderTextItem}
        renderOverlay={renderTextOverlay}
        onSwipeUp={onSwipeUp}
        swipeUpOffset={250}
        verticalPosition={verticalPosition}
      />
    );
    await act(() => swipeVertically(-300));
    await waitFor(() => expect(onSwipeUp).toHaveBeenCalledWith(0));
    await waitFor(() => expect(verticalPosition.value).toBeLessThan(-100));
  });

  it('brings a raised item back on a pull down, without closing', async () => {
    jest.useFakeTimers();
    try {
      const onSwipeToClose = jest.fn();
      const onSwipeUp = jest.fn();
      const onSwipeUpEnd = jest.fn();
      await render(
        <Gallery
          data={makeData(3)}
          containerDimensions={{ width: 300, height: 600 }}
          renderItem={renderTextItem}
          renderOverlay={renderTextOverlay}
          onSwipeToClose={onSwipeToClose}
          onSwipeUp={onSwipeUp}
          onSwipeUpEnd={onSwipeUpEnd}
          swipeUpOffset={250}
        />
      );
      await act(() => swipeVertically(-300));
      await act(() => jest.advanceTimersByTime(2000));
      expect(onSwipeUp).toHaveBeenCalledWith(0);
      await act(() => swipeVertically(300));
      await act(() => jest.advanceTimersByTime(2000));
      expect(onSwipeUpEnd).toHaveBeenCalledWith(0);
      expect(onSwipeToClose).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('goes by the direction which crossed the threshold', async () => {
    const onSwipeToClose = jest.fn();
    const onSwipeUp = jest.fn();
    await renderSwipeableGallery({ onSwipeToClose, onSwipeUp });
    // A fling down, then a pause above the start before the finger lifts
    await act(() =>
      fireGestureHandler(getByGestureTestId('gallery-overlay-pan-0'), [
        { state: State.BEGAN, translationY: 0, velocityY: 0 },
        { state: State.ACTIVE, translationY: -40, velocityY: 1300 },
        { translationY: -30, velocityY: 1300 },
        { state: State.END, translationY: -30, velocityY: 0 },
      ])
    );
    await waitFor(() => expect(onSwipeToClose).toHaveBeenCalledTimes(1));
    expect(onSwipeUp).not.toHaveBeenCalled();
  });

  it('still closes on a swipe down when onSwipeUp is given', async () => {
    const onSwipeToClose = jest.fn();
    const onSwipeUp = jest.fn();
    await renderSwipeableGallery({ onSwipeToClose, onSwipeUp });
    await act(() => swipeVertically(300));
    await waitFor(() => expect(onSwipeToClose).toHaveBeenCalledTimes(1));
    expect(onSwipeUp).not.toHaveBeenCalled();
  });

  it('closes on a swipe up without onSwipeUp', async () => {
    const onSwipeToClose = jest.fn();
    await renderSwipeableGallery({ onSwipeToClose });
    await act(() => swipeVertically(-300));
    await waitFor(() => expect(onSwipeToClose).toHaveBeenCalledTimes(1));
  });

  it('does not swipe up again on the next pan', async () => {
    const onSwipeToClose = jest.fn();
    const onSwipeUp = jest.fn();
    await renderSwipeableGallery({ onSwipeToClose, onSwipeUp });
    await act(() => swipeVertically(-300));
    // A horizontal pan leaves the vertical state of the previous one as it was
    await act(() =>
      fireGestureHandler(getByGestureTestId('gallery-overlay-pan-0'), [
        {
          state: State.BEGAN,
          translationX: 0,
          translationY: 0,
          velocityX: 0,
          velocityY: 0,
        },
        {
          state: State.ACTIVE,
          translationX: 12,
          translationY: 0,
          velocityX: 50,
          velocityY: 0,
        },
        {
          state: State.END,
          translationX: 15,
          translationY: 0,
          velocityX: 50,
          velocityY: 0,
        },
      ])
    );
    await waitFor(() => expect(onSwipeUp).toHaveBeenCalledTimes(1));
    expect(onSwipeToClose).not.toHaveBeenCalled();
  });

  it('can stop drawing an overlay which calls hooks', async () => {
    const HookOverlay = ({ index }: RenderOverlayInfo<string>) => {
      const [label] = React.useState(`hook overlay ${index}`);
      return <Text testID={`overlay-${index}`}>{label}</Text>;
    };
    const { rerender } = await render(
      <Gallery
        data={makeData(1)}
        renderItem={renderTextItem}
        renderOverlay={HookOverlay}
      />
    );
    expect(screen.getByText('hook overlay 0')).toBeTruthy();

    await rerender(<Gallery data={makeData(1)} renderItem={renderTextItem} />);
    expect(screen.queryByTestId('overlay-0')).toBeNull();
    expect(screen.getByTestId('item-0')).toBeTruthy();
  });
});

describe('Gallery renderEndPage', () => {
  it('renders the end page after the last item, with the page size', async () => {
    await render(
      <Gallery
        data={makeData(2)}
        containerDimensions={{ width: 320, height: 480 }}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(screen.getByTestId('item-1')).toBeTruthy();
    expect(screen.getByText('end 2 320x480')).toBeTruthy();
  });

  it('counts the end page in the numToRender window', async () => {
    await render(
      <Gallery
        data={makeData(10)}
        numToRender={3}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(screen.queryByTestId('end-page')).toBeNull();
  });

  it('opens on the end page with initialIndex = data.length', async () => {
    await render(
      <Gallery
        data={makeData(10)}
        initialIndex={10}
        numToRender={3}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(screen.getByTestId('end-page')).toBeTruthy();
    expect(screen.getByTestId('item-9')).toBeTruthy();
    expect(screen.queryByTestId('item-8')).toBeNull();
  });

  it('reports the end page index on ref.setIndex', async () => {
    const onIndexChange = jest.fn();
    const ref = React.createRef<GalleryRef>();
    await render(
      <Gallery
        ref={ref}
        data={makeData(10)}
        numToRender={3}
        onIndexChange={onIndexChange}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );

    await act(() => {
      ref.current?.setIndex(10, true);
    });

    expect(screen.getByTestId('end-page')).toBeTruthy();
    await waitFor(() => expect(onIndexChange).toHaveBeenCalledWith(10));
  });

  it('never renders an overlay on the end page', async () => {
    const renderOverlay = jest.fn(renderTextOverlay);
    await render(
      <Gallery
        data={makeData(1)}
        renderItem={renderTextItem}
        renderOverlay={renderOverlay}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(screen.getByTestId('end-page')).toBeTruthy();
    expect(renderOverlay.mock.calls.map(([info]) => info.index)).not.toContain(
      1
    );
  });

  it('does not ask keyExtractor for the end page key', async () => {
    const keyExtractor = jest.fn((item: string, _index: number) => item);
    await render(
      <Gallery
        data={makeData(2)}
        keyExtractor={keyExtractor}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(keyExtractor.mock.calls.map(([, index]) => index)).not.toContain(2);
  });

  it('shows the end page alone when there is no item', async () => {
    await render(
      <Gallery
        data={[] as string[]}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(screen.getByTestId('end-page')).toBeTruthy();
  });

  it('stays on the end page when items are added', async () => {
    const onIndexChange = jest.fn();
    const { rerender } = await render(
      <Gallery
        data={makeData(5)}
        initialIndex={5}
        numToRender={3}
        onIndexChange={onIndexChange}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(screen.getByText('end 5 750x1334')).toBeTruthy();

    await rerender(
      <Gallery
        data={makeData(8)}
        numToRender={3}
        onIndexChange={onIndexChange}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(screen.getByText('end 8 750x1334')).toBeTruthy();
    expect(screen.queryByTestId('item-5')).toBeNull();
    await waitFor(() => expect(onIndexChange).toHaveBeenLastCalledWith(8));
  });

  it('stays on the end page when items are removed', async () => {
    const onIndexChange = jest.fn();
    const { rerender } = await render(
      <Gallery
        data={makeData(5)}
        initialIndex={5}
        numToRender={3}
        onIndexChange={onIndexChange}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );

    await rerender(
      <Gallery
        data={makeData(2)}
        numToRender={3}
        onIndexChange={onIndexChange}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(screen.getByText('end 2 750x1334')).toBeTruthy();
    await waitFor(() => expect(onIndexChange).toHaveBeenLastCalledWith(2));
  });

  it('can stop drawing an end page which calls hooks', async () => {
    const HookEndPage = ({ index }: RenderEndPageInfo) => {
      const [label] = React.useState(`hook end ${index}`);
      return <Text>{label}</Text>;
    };
    const { rerender } = await render(
      <Gallery
        data={makeData(1)}
        renderItem={renderTextItem}
        renderEndPage={HookEndPage}
      />
    );
    expect(screen.getByText('hook end 1')).toBeTruthy();

    await rerender(<Gallery data={makeData(1)} renderItem={renderTextItem} />);
    expect(screen.queryByText('hook end 1')).toBeNull();
  });

  it('goes back to the last item when the end page is removed', async () => {
    const onIndexChange = jest.fn();
    const { rerender } = await render(
      <Gallery
        data={makeData(5)}
        initialIndex={5}
        numToRender={3}
        onIndexChange={onIndexChange}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(screen.getByTestId('end-page')).toBeTruthy();

    await rerender(
      <Gallery
        data={makeData(5)}
        numToRender={3}
        onIndexChange={onIndexChange}
        renderItem={renderTextItem}
      />
    );
    expect(screen.queryByTestId('end-page')).toBeNull();
    expect(screen.getByTestId('item-4')).toBeTruthy();
    await waitFor(() => expect(onIndexChange).toHaveBeenLastCalledWith(4));
  });

  it('loops from the first item back to the end page', async () => {
    await render(
      <Gallery
        data={makeData(5)}
        numToRender={3}
        loop
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    // with loop, the end page is the previous neighbour of index 0
    expect(screen.getByTestId('end-page')).toBeTruthy();
    expect(screen.getByTestId('item-1')).toBeTruthy();
    expect(screen.queryByTestId('item-4')).toBeNull();
  });
});

describe('Gallery gestures with an end page', () => {
  const dimensions = { width: 300, height: 600 };

  // A swipe of most of the page, quick enough to snap to the next page
  const swipe = (testId: string, translationX: number) =>
    act(() => {
      fireGestureHandler(getByGestureTestId(testId), [
        { state: State.BEGAN, translationX: 0, velocityX: 0 },
        { state: State.ACTIVE, translationX: translationX / 10 },
        { translationX: translationX / 2 },
        { translationX, velocityX: translationX * 4 },
        { state: State.END, translationX, velocityX: translationX * 4 },
      ]);
    });

  const renderGallery = (props: { initialIndex: number; loop?: boolean }) => {
    const onIndexChange = jest.fn();
    return render(
      <Gallery
        data={makeData(3)}
        containerDimensions={dimensions}
        onIndexChange={onIndexChange}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
        {...props}
      />
    ).then(() => onIndexChange);
  };

  it('swipes from the last item to the end page and back', async () => {
    const onIndexChange = await renderGallery({ initialIndex: 2 });

    await swipe('gallery-pan-2', -250);
    await waitFor(() => expect(onIndexChange).toHaveBeenLastCalledWith(3));

    await swipe('gallery-pan-3', 250);
    await waitFor(() => expect(onIndexChange).toHaveBeenLastCalledWith(2));
  });

  it('stays on the end page past it without loop', async () => {
    const onIndexChange = await renderGallery({ initialIndex: 3 });
    onIndexChange.mockClear();

    await swipe('gallery-pan-3', -250);
    expect(onIndexChange).not.toHaveBeenCalledWith(4);
    expect(screen.getByTestId('end-page')).toBeTruthy();
  });

  it('loops from the end page to the first item and back', async () => {
    const onIndexChange = await renderGallery({ initialIndex: 3, loop: true });

    await swipe('gallery-pan-3', -250);
    await waitFor(() => expect(onIndexChange).toHaveBeenLastCalledWith(0));

    await swipe('gallery-pan-0', 250);
    await waitFor(() => expect(onIndexChange).toHaveBeenLastCalledWith(3));
  });

  it('never zooms or taps the end page', async () => {
    await render(
      <Gallery
        data={makeData(1)}
        initialIndex={1}
        containerDimensions={dimensions}
        onTap={jest.fn()}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(getByGestureTestId('gallery-pinch-1').config.enabled).toBe(false);
    expect(getByGestureTestId('gallery-double-tap-1').config.enabled).toBe(
      false
    );
    expect(getByGestureTestId('gallery-tap-1').config.enabled).toBe(false);
    expect(getByGestureTestId('gallery-pan-1').config.enabled).toBe(true);
    // The items keep theirs
    expect(getByGestureTestId('gallery-pinch-0').config.enabled).toBe(true);
    expect(getByGestureTestId('gallery-tap-0').config.enabled).toBe(true);
  });

  it('pans from the whole end page by default', async () => {
    await renderGallery({ initialIndex: 3 });
    expect(getByGestureTestId('gallery-pan-3').config.hitSlop).toBeUndefined();
  });

  it('pans from the leading edge of the end page only with endPageSwipeEdgeWidth', async () => {
    await render(
      <Gallery
        data={makeData(1)}
        initialIndex={1}
        containerDimensions={dimensions}
        endPageSwipeEdgeWidth={40}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    expect(getByGestureTestId('gallery-pan-1').config.hitSlop).toEqual({
      left: 0,
      width: 40,
    });
    // The items pan from anywhere
    expect(getByGestureTestId('gallery-pan-0').config.hitSlop).toBeUndefined();
  });

  it('swipes back from the leading edge of the end page', async () => {
    const onIndexChange = jest.fn();
    await render(
      <Gallery
        data={makeData(3)}
        initialIndex={3}
        containerDimensions={dimensions}
        onIndexChange={onIndexChange}
        endPageSwipeEdgeWidth={40}
        renderItem={renderTextItem}
        renderEndPage={renderTextEndPage}
      />
    );
    await swipe('gallery-pan-3', 250);
    await waitFor(() => expect(onIndexChange).toHaveBeenLastCalledWith(2));
  });
});
