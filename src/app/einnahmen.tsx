import { useRouter } from 'expo-router';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BavColors } from '@/constants/theme';
import { useHistory } from '@/store/history-store';

const DANGER = '#c14a3a';

const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €';

const fmtSince = (ts: number) => {
  if (ts === 0) return 'Schichtbeginn';
  const d = new Date(ts);
  return (
    d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) +
    ', ' +
    d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) +
    ' Uhr'
  );
};

export default function EinnahmenScreen() {
  const router = useRouter();
  const { totalTips, tipResetAt, resetTips } = useHistory();

  const handleReset = () => {
    Alert.alert(
      'Trinkgeld zurücksetzen',
      'Möchtest du das gesammelte Trinkgeld wirklich auf 0,00 € setzen?',
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Zurücksetzen', style: 'destructive', onPress: resetTips },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.appBar}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.appBarTitle}>Einnahmen</Text>
        <View style={styles.appBarSpacer} />
      </View>

      <View style={styles.content}>
        <View style={styles.tipBox}>
          <Text style={styles.tipLabel}>Trinkgeld gesammelt</Text>
          <Text style={styles.tipAmount}>{fmt(totalTips)}</Text>
          <Text style={styles.tipSince}>seit {fmtSince(tipResetAt)}</Text>
        </View>

        <TouchableOpacity style={styles.resetBtn} onPress={handleReset} activeOpacity={0.75}>
          <Text style={styles.resetText}>↺ Trinkgeld zurücksetzen</Text>
        </TouchableOpacity>

        <Text style={styles.hint}>
          Setzt den Zähler auf 0,00 € zurück. Die Verlaufseinträge bleiben erhalten.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BavColors.paper },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: BavColors.ink,
    backgroundColor: '#fff',
  },
  back: { fontSize: 24, color: BavColors.ink, width: 40 },
  appBarTitle: { fontSize: 20, fontWeight: '700', color: BavColors.ink },
  appBarSpacer: { width: 40 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 20,
  },
  tipBox: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: BavColors.beerTile,
    borderWidth: 1.5,
    borderColor: BavColors.orange,
    borderRadius: 12,
    paddingVertical: 28,
    paddingHorizontal: 20,
    gap: 6,
  },
  tipLabel: {
    fontSize: 15,
    color: BavColors.orange,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tipAmount: {
    fontSize: 52,
    fontWeight: '700',
    color: BavColors.ink,
    marginVertical: 4,
  },
  tipSince: {
    fontSize: 13,
    color: BavColors.inkSoft,
  },
  resetBtn: {
    borderWidth: 1.5,
    borderColor: DANGER,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  resetText: {
    fontSize: 16,
    fontWeight: '600',
    color: DANGER,
  },
  hint: {
    fontSize: 13,
    color: BavColors.inkSoft,
    textAlign: 'center',
    lineHeight: 18,
  },
});
