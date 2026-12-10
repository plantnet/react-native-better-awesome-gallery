import {
  RouteProp,
  useNavigation,
  useRoute,
  useIsFocused,
  NavigationProp,
} from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AwesomeGallery, {
  GalleryRef,
  RenderEndPageInfo,
  RenderItemInfo,
  RenderOverlayInfo,
} from 'react-native-better-awesome-gallery';
import * as React from 'react';
import type { NavParams } from '../navigation/types';
import { Image } from 'expo-image';
import Animated, {
  FadeInDown,
  FadeInUp,
  FadeOutDown,
  FadeOutUp,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from 'react-native-gesture-handler';

const renderItem = ({
  item,
  setImageDimensions,
}: RenderItemInfo<{ uri: string }>) => {
  return (
    <Image
      source={item.uri}
      style={StyleSheet.absoluteFill}
      contentFit="contain"
      onLoad={(e) => {
        const { width, height } = e.source;
        setImageDimensions({ width, height });
      }}
    />
  );
};

// Stays in the corner while the image is zoomed or panned
const renderOverlay = ({ index }: RenderOverlayInfo<{ uri: string }>) => (
  <View
    pointerEvents="none"
    style={styles.badge}
    testID={`photos_overlay_${index}`}
  >
    <Text style={styles.badgeText}>#{index + 1}</Text>
  </View>
);

export const Photos = () => {
  const { top, bottom } = useSafeAreaInsets();
  const { setParams, goBack } =
    useNavigation<NavigationProp<NavParams, 'Photos'>>();
  const isFocused = useIsFocused();
  const { params } = useRoute<RouteProp<NavParams, 'Photos'>>();
  const gallery = useRef<GalleryRef>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [infoVisible, setInfoVisible] = useState(true);

  useEffect(() => {
    StatusBar.setBarStyle(isFocused ? 'light-content' : 'dark-content', true);
    if (!isFocused) {
      StatusBar.setHidden(false, 'fade');
    }
  }, [isFocused]);

  const onIndexChange = useCallback(
    (index: number) => {
      isFocused && setParams({ index });
    },
    [isFocused, setParams]
  );

  // The end page comes after the last image
  const pageCount = params.images.length + 1;
  const isEndPage = params.index === params.images.length;

  const renderEndPage = ({ width }: RenderEndPageInfo) => (
    <View style={[styles.endPage, { width }]} testID="photos_end_page">
      <Text style={styles.endPageText}>You have seen all the photos</Text>
      {/* A gesture handler touchable: a swipe starting on it pages, not presses */}
      <Pressable
        testID="photos_end_page_restart"
        onPress={() => gallery.current?.setIndex(0)}
      >
        <Text style={styles.buttonText}>Back to the first one</Text>
      </Pressable>
    </View>
  );

  // The end page is never tapped: the toolbars stay there
  const isInfoVisible = infoVisible || isEndPage;

  const onTap = () => {
    StatusBar.setHidden(infoVisible, 'slide');
    setInfoVisible(!infoVisible);
  };

  return (
    <View style={styles.container} testID="photos_screen">
      {isInfoVisible && (
        <Animated.View
          entering={mounted ? FadeInUp.duration(250) : undefined}
          exiting={FadeOutUp.duration(250)}
          style={[
            styles.toolbar,
            {
              height: top + 60,
              paddingTop: top,
            },
          ]}
        >
          <View style={styles.textContainer}>
            <Text style={styles.headerText} testID="photos_counter">
              {isEndPage
                ? 'End'
                : `${params.index + 1} of ${params.images.length}`}
            </Text>
          </View>
        </Animated.View>
      )}
      <AwesomeGallery
        ref={gallery}
        data={params.images.map((uri) => ({ uri }))}
        keyExtractor={(item) => item.uri}
        renderItem={renderItem}
        renderOverlay={renderOverlay}
        renderEndPage={renderEndPage}
        initialIndex={params.index}
        numToRender={3}
        doubleTapInterval={150}
        onIndexChange={onIndexChange}
        onSwipeToClose={goBack}
        onTap={onTap}
        loop
        onScaleEnd={(scale) => {
          if (scale < 0.8) {
            goBack();
          }
        }}
      />
      {isInfoVisible && (
        <Animated.View
          entering={mounted ? FadeInDown.duration(250) : undefined}
          exiting={FadeOutDown.duration(250)}
          style={[
            styles.toolbar,
            styles.bottomToolBar,
            {
              height: bottom + 100,
              paddingBottom: bottom,
            },
          ]}
        >
          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={styles.textContainer}
              testID="photos_previous"
              onPress={() =>
                gallery.current?.setIndex(
                  params.index === 0 ? pageCount - 1 : params.index - 1
                )
              }
            >
              <Text style={styles.buttonText}>Previous</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.textContainer}
              testID="photos_next"
              onPress={() =>
                gallery.current?.setIndex(
                  params.index === pageCount - 1 ? 0 : params.index + 1,
                  true
                )
              }
            >
              <Text style={styles.buttonText}>Next</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  textContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  buttonsContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  toolbar: {
    position: 'absolute',
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 1,
  },
  bottomToolBar: {
    bottom: 0,
  },
  badge: {
    position: 'absolute',
    top: 120,
    left: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  badgeText: {
    color: 'white',
    fontWeight: '600',
  },
  endPage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  endPageText: {
    fontSize: 18,
    color: 'white',
  },
  headerText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
  },
});
