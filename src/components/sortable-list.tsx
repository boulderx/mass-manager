// Drag-to-reorder list built on PanResponder — no react-native-reanimated dependency.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PanResponder, ScrollView, StyleSheet, View } from 'react-native';

export type SortableRenderItemParams<T> = {
  item: T;
  drag: () => void;
  isActive: boolean;
};

type Props<T> = {
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem: (params: SortableRenderItemParams<T>) => React.ReactNode;
  onDragEnd: (params: { data: T[] }) => void;
  style?: object;
  contentContainerStyle?: object;
  ItemSeparatorComponent?: (() => React.ReactElement) | null;
  ListEmptyComponent?: React.ReactElement | null;
};

export function moveItem<T>(arr: T[], from: number, to: number): T[] {
  const result = [...arr];
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
}

export function SortableList<T>({
  data,
  keyExtractor,
  renderItem,
  onDragEnd,
  style,
  contentContainerStyle,
  ItemSeparatorComponent,
  ListEmptyComponent,
}: Props<T>) {
  const [displayData, setDisplayData] = useState<T[]>(data);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [scrollEnabled, setScrollEnabled] = useState(true);

  const isDraggingRef = useRef(false);
  const originalDataRef = useRef<T[]>(data);
  const startIndexRef = useRef(0);
  const currentIndexRef = useRef(0);
  const itemHeightsRef = useRef<number[]>([]);
  const onDragEndRef = useRef(onDragEnd);
  onDragEndRef.current = onDragEnd;

  // Sync external data changes (add/delete) only when not dragging
  useEffect(() => {
    if (!isDraggingRef.current) {
      setDisplayData(data);
      originalDataRef.current = data;
    }
  }, [data]);

  const commitDrag = useCallback(() => {
    isDraggingRef.current = false;
    const finalData = moveItem(
      originalDataRef.current,
      startIndexRef.current,
      currentIndexRef.current,
    );
    onDragEndRef.current({ data: finalData });
    setScrollEnabled(true);
    setActiveKey(null);
  }, []);

  const cancelDrag = useCallback(() => {
    isDraggingRef.current = false;
    setDisplayData(originalDataRef.current);
    setScrollEnabled(true);
    setActiveKey(null);
  }, []);

  // PanResponder lives on the container and only claims the gesture while dragging.
  // After onLongPress fires, the TouchableOpacity releases the responder; the next
  // move event has no owner, so onMoveShouldSetPanResponder can claim it.
  const containerPR = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: () => isDraggingRef.current,
      onMoveShouldSetPanResponderCapture: () => isDraggingRef.current,
      onPanResponderMove: (_, gs) => {
        if (!isDraggingRef.current) return;
        const heights = itemHeightsRef.current.filter((h) => h > 0);
        const avgH =
          heights.length > 0
            ? heights.reduce((a, b) => a + b, 0) / heights.length + 6
            : 52;
        const steps = Math.round(gs.dy / avgH);
        const newIdx = Math.max(
          0,
          Math.min(originalDataRef.current.length - 1, startIndexRef.current + steps),
        );
        if (newIdx !== currentIndexRef.current) {
          currentIndexRef.current = newIdx;
          setDisplayData(moveItem(originalDataRef.current, startIndexRef.current, newIdx));
        }
      },
      onPanResponderRelease: commitDrag,
      onPanResponderTerminate: cancelDrag,
    }),
  ).current;

  const startDrag = useCallback((key: string, index: number) => {
    if (isDraggingRef.current) return;
    isDraggingRef.current = true;
    startIndexRef.current = index;
    currentIndexRef.current = index;
    originalDataRef.current = displayData;
    setScrollEnabled(false);
    setActiveKey(key);
  }, [displayData]);

  return (
    <View style={[styles.container, style]} {...containerPR.panHandlers}>
      <ScrollView scrollEnabled={scrollEnabled} contentContainerStyle={contentContainerStyle}>
        {displayData.length === 0
          ? (ListEmptyComponent ?? null)
          : displayData.map((item, index) => {
              const key = keyExtractor(item);
              return (
                <React.Fragment key={key}>
                  {index > 0 && ItemSeparatorComponent ? <ItemSeparatorComponent /> : null}
                  <View
                    onLayout={(e) => {
                      itemHeightsRef.current[index] = e.nativeEvent.layout.height;
                    }}
                  >
                    {renderItem({
                      item,
                      drag: () => startDrag(key, index),
                      isActive: activeKey === key,
                    })}
                  </View>
                </React.Fragment>
              );
            })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});