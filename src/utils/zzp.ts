import type { ZZPInkomen } from '@/types'

export interface ZZPResultaat {
  toetsinkomen: number
  waarschuwing: string | null
  metToetsbaar: boolean
}

// Bereken ZZP toetsinkomen conform hypotheeknorm
// Standaard: 3-jaarsgemiddelde (of gemiddelde beschikbare jaren)
// Conservatief: laagste van de 3 jaren
export function berekenZZPToetsinkomen(zzp: ZZPInkomen): ZZPResultaat {
  const { jaar1, jaar2, jaar3, aantalJarenActief, conservatief } = zzp

  if (aantalJarenActief === 0) {
    return {
      toetsinkomen: 0,
      waarschuwing: 'Minder dan 1 jaar ZZP actief: hypotheek aanvragen is in de meeste gevallen niet mogelijk. Raadpleeg een adviseur.',
      metToetsbaar: false,
    }
  }

  if (aantalJarenActief === 1) {
    return {
      toetsinkomen: jaar1,
      waarschuwing: 'Slechts 1 jaar ZZP-inkomen beschikbaar. Veel geldverstrekkers vereisen minimaal 3 jaar. Kans op afwijzing is hoog.',
      metToetsbaar: true,
    }
  }

  if (aantalJarenActief === 2) {
    const gemiddelde = (jaar1 + jaar2) / 2
    const laagste = Math.min(jaar1, jaar2)
    const toetsinkomen = conservatief ? laagste : gemiddelde
    return {
      toetsinkomen: Math.round(toetsinkomen),
      waarschuwing: '2 jaar ZZP-inkomen beschikbaar. Sommige geldverstrekkers accepteren dit, anderen vereisen 3 jaar.',
      metToetsbaar: true,
    }
  }

  // 3+ jaar: gebruik 3-jaarsgemiddelde of laagste jaar
  const jarenWaarden = [jaar1, jaar2, jaar3]
  const gemiddelde = jarenWaarden.reduce((a, b) => a + b, 0) / 3
  const laagste = Math.min(...jarenWaarden)
  const toetsinkomen = conservatief ? laagste : gemiddelde

  return {
    toetsinkomen: Math.round(toetsinkomen),
    waarschuwing: null,
    metToetsbaar: true,
  }
}
