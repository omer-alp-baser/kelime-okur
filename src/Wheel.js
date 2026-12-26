// Kaydırmalı sayı seçici (saat ve süre için)
import { useRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

const ROW = 52;

function Column({ t, values, value, onChange, name, pad }) {
  const list = useRef(null);
  const start = useRef(Math.max(0, values.indexOf(value)) * ROW).current;
  const go = (i) => { list.current?.scrollTo({ y: i * ROW, animated: true }); onChange(values[i]); };
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <ScrollView ref={list} nestedScrollEnabled showsVerticalScrollIndicator={false} snapToInterval={ROW} decelerationRate="fast"
        contentOffset={{ x: 0, y: start }} onLayout={() => list.current?.scrollTo({ y: start, animated: false })}
        scrollEventThrottle={16} style={{ height: ROW * 3, width: 96, flexGrow: 0 }} contentContainerStyle={{ paddingVertical: ROW }}
        onScroll={(e) => {
          const v = values[Math.max(0, Math.min(values.length - 1, Math.round(e.nativeEvent.contentOffset.y / ROW)))];
          if (v !== value) onChange(v);
        }}>
        {values.map((v, i) => (
          <Pressable key={v} onPress={() => go(i)} accessibilityLabel={`${v} ${name}`} style={{ height: ROW, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: v === value ? 36 : 28, fontWeight: '700', color: v === value ? t.text : t.sub, opacity: v === value ? 1 : 0.4 }}>
              {pad ? String(v).padStart(2, '0') : v}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <Text style={{ color: t.sub, fontSize: 13 }}>{name}</Text>
    </View>
  );
}

export default function Wheel({ t, columns }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 28 }}>
      {columns.map((c) => <Column key={c.name} t={t} {...c} />)}
    </View>
  );
}
