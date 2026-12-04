import { Image } from 'expo-image';
import { type Ref, useImperativeHandle } from 'react';
import { StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { CropTransform } from '@/lib/card';

export interface ZoomableImageHandle {
  getTransform: () => CropTransform;
}

interface ZoomableImageProps {
  uri: string;
  image: { width: number; height: number };
  frame: { width: number; height: number };
  /** `cover` riempie sempre la cornice (ritaglio), `contain` mostra tutta l'immagine (visualizzazione). */
  mode: 'cover' | 'contain';
  maxScale?: number;
  ref?: Ref<ZoomableImageHandle>;
}

const clamp = (value: number, min: number, max: number) => {
  'worklet';
  return Math.min(Math.max(value, min), max);
};

/** Immagine con pinch-zoom, trascinamento e doppio tap per tornare all'inizio. */
export function ZoomableImage({ uri, image, frame, mode, maxScale = 5, ref }: ZoomableImageProps) {
  const base = mode === 'cover' ? Math.max(frame.width / image.width, frame.height / image.height) : Math.min(frame.width / image.width, frame.height / image.height);
  const baseWidth = image.width * base;
  const baseHeight = image.height * base;

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  useImperativeHandle(ref, () => ({
    getTransform: () => ({ scale: scale.get(), translateX: translateX.get(), translateY: translateY.get() }),
  }));

  const boundX = (s: number) => {
    'worklet';
    return Math.max(0, (baseWidth * s - frame.width) / 2);
  };
  const boundY = (s: number) => {
    'worklet';
    return Math.max(0, (baseHeight * s - frame.height) / 2);
  };

  const pinch = Gesture.Pinch()
    .onUpdate(event => {
      const next = clamp(savedScale.get() * event.scale, 1, maxScale);
      scale.set(next);
      translateX.set(clamp(translateX.get(), -boundX(next), boundX(next)));
      translateY.set(clamp(translateY.get(), -boundY(next), boundY(next)));
    })
    .onEnd(() => {
      savedScale.set(scale.get());
      savedX.set(translateX.get());
      savedY.set(translateY.get());
    });

  const pan = Gesture.Pan()
    .minPointers(1)
    .maxPointers(2)
    .onUpdate(event => {
      translateX.set(clamp(savedX.get() + event.translationX, -boundX(scale.get()), boundX(scale.get())));
      translateY.set(clamp(savedY.get() + event.translationY, -boundY(scale.get()), boundY(scale.get())));
    })
    .onEnd(() => {
      savedX.set(translateX.get());
      savedY.set(translateY.get());
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      const next = scale.get() > 1 ? 1 : Math.min(2.5, maxScale);
      scale.set(withTiming(next));
      savedScale.set(next);
      translateX.set(withTiming(0));
      translateY.set(withTiming(0));
      savedX.set(0);
      savedY.set(0);
    });

  const gesture = Gesture.Simultaneous(pinch, pan, doubleTap);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }, { translateY: translateY.get() }, { scale: scale.get() }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.frame, { width: frame.width, height: frame.height }]}>
        <Animated.View style={[{ width: baseWidth, height: baseHeight }, animatedStyle]}>
          <Image source={{ uri }} style={styles.image} contentFit="fill" accessibilityIgnoresInvertColors />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
