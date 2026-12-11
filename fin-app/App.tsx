import React from 'react';
import { ScrollView, Text, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFonts, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { COLORS, FONTS } from './src/theme/tokens';
import { RetroCard } from './src/components/RetroCard';
import { RetroButton } from './src/components/RetroButton';

export default function App() {
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_700Bold,
    SpaceMono_400Regular,
    SpaceMono_700Bold,
    Inter_400Regular,
    Inter_600SemiBold,
  });

  if (!fontsLoaded) return null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.appTitle}>FIN // DEZEMBRO 2026</Text>

        <RetroCard
          headerLabel="Saldo consolidado"
          headerBg={COLORS.accentGreen}
          title="R$ 4.250,00"
          footerLeft="Entradas: R$ 6.000,00"
          footerRight="Saídas: R$ 1.750,00"
          activeShadow
        />

        <RetroCard
          headerLabel="Entrada • Salário"
          headerBg={COLORS.accentLilac}
          title="R$ 5.200,00"
          footerLeft="Banco: Nubank"
          footerRight="05/12/2026"
        />

        <RetroCard
          headerLabel="Despesa • Automóvel"
          headerBg={COLORS.accentRed}
          title="R$ 450,00"
          footerLeft="Crédito • Revisão"
          footerRight="Parcela 01/02"
        />

        <View style={styles.actions}>
          <RetroButton label="+ NOVA ENTRADA" onPress={() => {}} bg={COLORS.accentLilac} />
          <RetroButton label="- NOVA DESPESA" onPress={() => {}} bg={COLORS.accentRed} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
  },
  appTitle: {
    fontFamily: FONTS.monoBold,
    fontSize: 16,
    color: COLORS.ink,
    marginBottom: 16,
  },
  actions: {
    marginTop: 8,
  },
});