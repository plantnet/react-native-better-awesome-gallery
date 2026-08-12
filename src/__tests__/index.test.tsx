import React from 'react';
import { Text } from 'react-native';
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react-native';
import Gallery, { snapPoint, useVector } from '../index';
import type { GalleryRef, RenderItemInfo } from '../index';

const renderTextItem = ({ item, index }: RenderItemInfo<string>) => (
  <Text testID={`item-${index}`}>{item}</Text>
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
