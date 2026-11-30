import { NameplateStore } from '../types/portal';

/**
 * Verified, essential nameplate data for 33/11 kV Sartodi Substation (Code: 284619)
 * Extracted from the official Sartodi Substation Analytics & Nameplate Register.
 * All SLD equipment IDs are preserved so clicking any symbol on SLD opens its real nameplate.
 */
export function createRealSartodiNameplates(): NameplateStore {
  return {
    transformers: [
      {
        id: 'tf_1',
        bay: 'Power T/F Bay-1 (Left)',
        name: '5 MVA Power Transformer No. 1',
        make: 'Telawne Power Equipments Pvt. Ltd.',
        serialNo: 'TPE - 2361',
        year: '2014',
        capacity: '5000 kVA (5 MVA)',
        voltageRatio: '33 / 11 kV',
        ratedCurrent: 'HV: 87.48 A | LV: 262.44 A',
        impedance: '7.26 %',
        vectorGroup: 'Dyn11',
        cooling: 'ONAN',
        tapChanger: 'OLTC — CTR, Pune / EO 16 (17 Steps: 34,650V ते 28,050V, Normal Tap 5 = 33,000V, 1.25%/step)',
        oilQty: '3700 L (OLTC: 380 L)',
        coreWeight: '7850 kg',
        totalWeight: '14495 kg',
        status: 'In Service (ON)',
        notes:
          'IS 2026 / IEC 60076 | BIL: 170/75 kVp | PFV: 70/28 kV | Oil Wt: 3145 kg | Temp Rise: Oil 45°C / Wdg 50°C | WTI CT: 263/5 A | HV Meter: X1095238 (SECURE Premier 300) | LV Meter: XD596070 (SECURE Premier 551)'
      },
      {
        id: 'tf_2',
        bay: 'Power T/F Bay-2 (Right)',
        name: '5 MVA Power Transformer No. 2',
        make: 'Telawne Power Equipments Pvt. Ltd.',
        serialNo: 'TPE - 2360',
        year: '2014',
        capacity: '5000 kVA (5 MVA)',
        voltageRatio: '33 / 11 kV',
        ratedCurrent: 'HV: 87.48 A | LV: 262.44 A',
        impedance: '7.30 %',
        vectorGroup: 'Dyn11',
        cooling: 'ONAN',
        tapChanger: 'OLTC — CTR, Pune / EO 16 (17 Steps: 34,650V ते 28,050V, Normal Tap 5 = 33,000V, 1.25%/step)',
        oilQty: '3700 L (OLTC: 380 L)',
        coreWeight: '7850 kg',
        totalWeight: '14495 kg',
        status: 'In Service (ON)',
        notes:
          'IS 2026 / IEC 60076 | BIL: 170/75 kVp | PFV: 70/28 kV | Oil Wt: 3145 kg | Temp Rise: Oil 45°C / Wdg 50°C | WTI CT: 263/5 A | HV Meter: X1095384 (SECURE Premier 300) | LV Meter: X0400243 (SECURE Premier 551)'
      },
      {
        id: 'tf_dtc',
        bay: '11kV LV-1 Auxiliary',
        name: '63 KVA Station Transformer (DTC)',
        make: 'MSEDCL Approved Make',
        serialNo: 'DTC-63-284619',
        year: '2014',
        capacity: '63 kVA',
        voltageRatio: '11 kV / 433 V',
        ratedCurrent: 'HV: 3.31 A | LV: 84.0 A',
        impedance: '4.50 %',
        vectorGroup: 'Dyn11',
        cooling: 'ONAN',
        tapChanger: 'Off-Circuit (+5% to -5%)',
        oilQty: '145 L',
        coreWeight: '210 kg',
        totalWeight: '465 kg',
        status: 'In Service (ON)',
        notes:
          'Substation Auxiliary Meter: HPL S/N M22440014920 (CT 50/5 A, MF 10). 11kV Isolator ➔ D.O. Fuse Set ➔ 63 KVA DTC.'
      }
    ],
    cts: [
      {
        id: 'ct_33main',
        bay: '33kV सफाळे मेन इनकमर',
        name: '33 kV Saphale Main Incomer C.T.',
        availableRatios: '200-400/5 & 300-600/5 A',
        connectedRatio: '200/100/1-1 A',
        mf: '600',
        insulationType: 'Outdoor Dry Type (12/28/75 kV)',
        stc: '13.1 kA / 1s',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/DR/18140/41', year: '2021', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/DR/18136/37', year: '2021', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          B: { make: 'Prasanna Electrotech', serialNo: 'SV/DR/18126/27', year: '2021', metCore: '10 VA, Class 0.2S', protCore: '15 VA, Class 5P20' }
        }
      },
      {
        id: 'ct_tf1',
        bay: '33kV T/F-1 HV Bay',
        name: 'Power Transformer No. 1 HV Side C.T.',
        availableRatios: '400-800/1 | 200-400/5 A',
        connectedRatio: '600/300/1-1 A',
        mf: '900',
        insulationType: 'Outdoor Dry / Oil Filled (36/70/170 kV)',
        stc: '25 kA / 1s',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/DR/24927', year: '-', metCore: '15 VA, Class 0.2S', protCore: '20 VA, Class 5P20' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/DR/24928', year: '-', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          B: { make: 'ELCONT', serialNo: '3015/C-17', year: '1995', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P' }
        }
      },
      {
        id: 'ct_tf2',
        bay: '33kV T/F-2 HV Bay',
        name: 'Power Transformer No. 2 HV Side C.T.',
        availableRatios: '400-200-100/1 A',
        connectedRatio: '400/200/100/1-1-1 A',
        mf: '600',
        insulationType: 'Outdoor Oil Filled (36/70/170 kV)',
        stc: '26.2 kA / 1s',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1637', year: '2014', metCore: '—', protCore: '—' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1630', year: '2014', metCore: '—', protCore: '—' },
          B: { make: 'Prasanna Electrotech', serialNo: 'नोंद बाकी', year: '2014', metCore: '—', protCore: '—' }
        }
      },
      {
        id: 'ct_lv1',
        bay: '11kV Incomer LV-1',
        name: '11 kV Incomer L.V. 1 C.T.',
        availableRatios: '400/200/5-5 A',
        connectedRatio: '400 / 5 A',
        mf: '80',
        insulationType: 'Outdoor (12/28/75 kV)',
        stc: '13.1 kA / 1s',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'तपशील नोंदविणे बाकी', serialNo: '—', year: '—', metCore: '—', protCore: '—' },
          Y: { make: 'तपशील नोंदविणे बाकी', serialNo: '—', year: '—', metCore: '—', protCore: '—' },
          B: { make: 'तपशील नोंदविणे बाकी', serialNo: '—', year: '—', metCore: '—', protCore: '—' }
        }
      },
      {
        id: 'ct_lv2',
        bay: '11kV Incomer LV-2',
        name: '11 kV Incomer L.V. 2 C.T.',
        availableRatios: '600-300/5 A',
        connectedRatio: '600/300/5-5 A',
        mf: '60',
        insulationType: 'Outdoor Oil Filled (12/28/75 kV)',
        stc: '13.1 kA / 1s',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1898', year: '2014', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1900', year: '2014', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          B: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1894', year: '2014', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' }
        }
      },
      {
        id: 'ct_205',
        bay: 'Bay 205 (11kV सफाळा)',
        name: '11 kV सफाळा फिडर (205) C.T.',
        availableRatios: '200-400/5 A',
        connectedRatio: '400/200/5-5 A',
        mf: '40',
        insulationType: 'Outdoor Oil Filled (12/28/75 kV)',
        stc: '13.1 kA / 1s',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/5803', year: '2013', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/5844', year: '2013', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          B: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1603', year: '2013', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' }
        }
      },
      {
        id: 'ct_204',
        bay: 'Bay 204 (11kV DFCCIL)',
        name: '11 kV DFCCIL Railway Feeder (204) C.T.',
        availableRatios: '400/200/5-5 A',
        connectedRatio: '200 / 5 A',
        mf: '40',
        insulationType: 'Outdoor Oil Filled (12/28/75 kV)',
        stc: '13.1 kA / 1s',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/ (S/N नोंद बाकी)', year: '—', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/ (S/N नोंद बाकी)', year: '—', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          B: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/ (S/N नोंद बाकी)', year: '—', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' }
        }
      },
      {
        id: 'ct_203',
        bay: 'Bay 203 (11kV नवघर)',
        name: '11 kV नवघर फिडर (203) C.T.',
        availableRatios: '200-400/5 A',
        connectedRatio: '400/200/5-5 A',
        mf: '40',
        insulationType: 'Outdoor Oil / Dry (12/28/75 kV)',
        stc: '13.1 kA / 1s',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/2500', year: '2015', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1598', year: '2014', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          B: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1603', year: '2022', metCore: '15 VA, Class 0.2S (Dry)', protCore: '15 VA, Class 5P10' }
        }
      },
      {
        id: 'ct_201',
        bay: 'Bay 201 (11kV पारगाव)',
        name: '11 kV पारगाव फिडर (201) C.T.',
        availableRatios: '200-400/5 A',
        connectedRatio: '400/200/5-5 A',
        mf: '40',
        insulationType: 'Outdoor Oil Filled (12/28/75 kV)',
        stc: '13.1 / 25 kA / 1s',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'AE/11/CT/03/183', year: '2016', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'AE/11/CT/03/185', year: '2016', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' },
          B: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1092', year: '2014', metCore: '15 VA, Class 0.5', protCore: '15 VA, Class 5P10' }
        }
      },
      {
        id: 'ct_206',
        bay: 'Bay 206 (11kV SPARE)',
        name: '11 kV SPARE बे (206) C.T.',
        availableRatios: '200-400/5 A',
        connectedRatio: '200 / 5 A',
        mf: '40',
        insulationType: 'Outdoor (12/28/75 kV)',
        stc: '13.1 kA / 1s',
        status: 'Spare / Standby',
        phases: {
          R: { make: 'Spare / Standby', serialNo: '—', year: '—', metCore: '—', protCore: '—' },
          Y: { make: 'Spare / Standby', serialNo: '—', year: '—', metCore: '—', protCore: '—' },
          B: { make: 'Spare / Standby', serialNo: '—', year: '—', metCore: '—', protCore: '—' }
        }
      },
      {
        id: 'ct_202',
        bay: 'Bay 202 (11kV SPARE)',
        name: '11 kV SPARE बे (202) C.T.',
        availableRatios: '200-400/5 A',
        connectedRatio: '200 / 5 A',
        mf: '40',
        insulationType: 'Outdoor (12/28/75 kV)',
        stc: '13.1 kA / 1s',
        status: 'Spare / Standby',
        phases: {
          R: { make: 'Spare / Standby', serialNo: '—', year: '—', metCore: '—', protCore: '—' },
          Y: { make: 'Spare / Standby', serialNo: '—', year: '—', metCore: '—', protCore: '—' },
          B: { make: 'Spare / Standby', serialNo: '—', year: '—', metCore: '—', protCore: '—' }
        }
      }
    ],
    pts: [
      {
        id: 'pt_33main',
        bay: '33kV सफाळे मेन इनकमर',
        name: '33 kV Saphale Main Incomer P.T. (R-Y-B)',
        voltageRatio: '33000/√3 V : 110/√3 V',
        voltageFactor: '1.2 Cont. / 1.9 for 30s',
        insulationType: 'Outdoor Dry Type (36/70/170 kV)',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/DR/18156/57', year: '2021', metWinding: 'Class 0.2S (100 VA)', protWinding: 'PS' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/DR/18154/55', year: '2021', metWinding: 'Class 0.2 (50 VA)', protWinding: '3P+3P (30/50 VA)' },
          B: { make: 'Prasanna Electrotech', serialNo: 'SV/DR/18158/59', year: '2021', metWinding: 'Class 0.2S (50 VA)', protWinding: '3P (100 VA)' }
        }
      },
      {
        id: 'pt_33bus',
        bay: '33kV Main Bus (T/F-1 & 2)',
        name: '33 kV Bus Common P.T. (Power T/F 1 & 2)',
        voltageRatio: '33000/√3 V : 110/√3 V',
        voltageFactor: '1.2 Cont. / 1.9 for 30s',
        insulationType: 'Outdoor (36/70/170 kV)',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1654', year: '2014', metWinding: 'Class 0.2 (50 VA)', protWinding: '3P+3P' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/387', year: '2013', metWinding: 'Class 0.2 (50 VA)', protWinding: '3P+3P' },
          B: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/433', year: '2013', metWinding: 'Class 0.2 (50 VA)', protWinding: '3P+3P' }
        }
      },
      {
        id: 'pt_11bus1',
        bay: '11kV Bus Section-1 (L.V. 1)',
        name: '11 kV L.V. 1 P.T. (R-Y-B)',
        voltageRatio: '11000/√3 V : 110/√3 V',
        voltageFactor: '1.2 Cont. / 1.9 for 30s',
        insulationType: 'Outdoor (28/75 kV)',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1641', year: '2014', metWinding: 'Class 0.5 (50 VA)', protWinding: '3P' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1643', year: '2014', metWinding: 'Class 0.5 (50 VA)', protWinding: '3P' },
          B: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1651', year: '2014', metWinding: 'Class 0.5 (50 VA)', protWinding: '3P' }
        }
      },
      {
        id: 'pt_11bus2',
        bay: '11kV Bus Section-2 (L.V. 2)',
        name: '11 kV L.V. 2 P.T. (R-Y-B)',
        voltageRatio: '11000/√3 V : 110/√3 V',
        voltageFactor: '1.2 Cont. / 1.9 for 30s',
        insulationType: 'Outdoor Oil Filled (28/75 kV)',
        status: 'In Service (ON)',
        phases: {
          R: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1650', year: '2014', metWinding: 'Class 0.5 (50 VA)', protWinding: '3P' },
          Y: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1646', year: '2014', metWinding: 'Class 0.5 (50 VA)', protWinding: '3P' },
          B: { make: 'Prasanna Electrotech', serialNo: 'SV/OD/1644', year: '2014', metWinding: 'Class 0.5 (50 VA)', protWinding: '3P' }
        }
      }
    ],
    vcbs: [
      {
        id: 'vcb_33_1',
        bay: '33kV T/F-1 HV',
        name: '33 kV Outdoor VCB (T/F No. 1)',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 36)',
        serialNo: 'SRA - 671-14',
        year: '2014',
        ratedKv: '33 kV',
        ratedAmp: '1600 A',
        breakingKa: '26.3 kA (3s) / 66 kA pk',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC (Wt: 700 kg)',
        status: 'In Service (ON)'
      },
      {
        id: 'vcb_33_2',
        bay: '33kV T/F-2 HV',
        name: '33 kV Outdoor VCB (T/F No. 2)',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 36)',
        serialNo: 'SRA - 670-14',
        year: '2014',
        ratedKv: '33 kV',
        ratedAmp: '1600 A',
        breakingKa: '26.3 kA (3s) / 66 kA pk',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC (Wt: 700 kg)',
        status: 'In Service (ON)'
      },
      {
        id: 'vcb_lv1',
        bay: '11kV Incomer LV-1',
        name: '11 kV VCB Breaker (L.V. 1)',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 12)',
        serialNo: 'SRA - 2553-14',
        year: '2014',
        ratedKv: '12 kV',
        ratedAmp: '800 A',
        breakingKa: '20 kA (3s) / 50 kA pk',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC (Wt: 450 kg)',
        status: 'In Service (ON)'
      },
      {
        id: 'vcb_lv2',
        bay: '11kV Incomer LV-2',
        name: '11 kV VCB Breaker (L.V. 2)',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 12)',
        serialNo: 'SRA - 2544-14',
        year: '2014',
        ratedKv: '12 kV',
        ratedAmp: '800 A',
        breakingKa: '20 kA (3s) / 50 kA pk',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC (Wt: 450 kg)',
        status: 'In Service (ON)'
      },
      {
        id: 'vcb_201',
        bay: 'Bay 201 (11kV पारगाव)',
        name: '11 kV Feeder VCB (Pargaon 201)',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 12)',
        serialNo: 'SRA - 2557-14',
        year: '2014',
        ratedKv: '12 kV',
        ratedAmp: '800 A',
        breakingKa: '20 kA (3s)',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC',
        status: 'In Service (ON)'
      },
      {
        id: 'vcb_202',
        bay: 'Bay 202 (Spare)',
        name: '11 kV Spare VCB (Bay 202)',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 12)',
        serialNo: 'SRA - 2524-14',
        year: '2014',
        ratedKv: '12 kV',
        ratedAmp: '800 A',
        breakingKa: '20 kA (3s)',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC',
        status: 'Spare / Standby'
      },
      {
        id: 'vcb_203',
        bay: 'Bay 203 (11kV नवघर)',
        name: '11 kV Feeder VCB (Navghar 203)',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 12)',
        serialNo: 'SRA - 2525-14',
        year: '2014',
        ratedKv: '12 kV',
        ratedAmp: '800 A',
        breakingKa: '20 kA (3s)',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC',
        status: 'In Service (ON)'
      },
      {
        id: 'vcb_204',
        bay: 'Bay 204 (11kV DFCCIL)',
        name: '11 kV Feeder VCB (DFCCIL 204)',
        make: 'STELMEC LIMITED (SPCV12-VC32)',
        serialNo: 'SLI22124883',
        year: '2022',
        ratedKv: '12 kV',
        ratedAmp: '1250 A',
        breakingKa: '25 kA (3s)',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC (Wt: 275 kg)',
        status: 'In Service (ON)'
      },
      {
        id: 'vcb_205',
        bay: 'Bay 205 (11kV सफाळा)',
        name: '11 kV Feeder VCB (Saphala 205)',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 12)',
        serialNo: 'SRA - 2521-14',
        year: '2014',
        ratedKv: '12 kV',
        ratedAmp: '800 A',
        breakingKa: '20 kA (3s)',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC',
        status: 'In Service (ON)'
      },
      {
        id: 'vcb_206',
        bay: 'Bay 206 (Spare)',
        name: '11 kV Spare VCB (Bay 206)',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 12)',
        serialNo: 'SRA - 2556-14',
        year: '2014',
        ratedKv: '12 kV',
        ratedAmp: '800 A',
        breakingKa: '20 kA (3s)',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC',
        status: 'Spare / Standby'
      },
      {
        id: 'vcb_cap1',
        bay: '11kV Capacitor Bank No. 1',
        name: '11 kV Capacitor Bank-1 VCB',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 12/26)',
        serialNo: 'SRA - 1224-12',
        year: '2014',
        ratedKv: '12 kV',
        ratedAmp: '800 A',
        breakingKa: '20 kA (3s)',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC',
        status: 'In Service (ON)'
      },
      {
        id: 'vcb_cap2',
        bay: '11kV Capacitor Bank No. 2',
        name: '11 kV Capacitor Bank-2 VCB',
        make: 'SHREEM ELECTRIC LIMITED (SHROD - 12/26)',
        serialNo: 'SRA - 1229-14',
        year: '2014',
        ratedKv: '12 kV',
        ratedAmp: '800 A',
        breakingKa: '20 kA (3s)',
        closingCoil: '30 V DC',
        tripCoil: '30 V DC',
        motorVolt: '230 V AC / 30 V DC',
        status: 'In Service (ON)'
      }
    ],
    aux: [
      // === 13 ENERGY METERS ===
      {
        id: 'm_33inc',
        bay: '33 KV INCOMMER',
        name: 'Energy Meter — 33 KV INCOMMER',
        make: 'SECURE Premier 551',
        serialNo: 'M32450021966',
        year: '2021',
        spec: 'CT Ratio: 200/100/1-1 A | MF: 600 | PT: 33kV/110V',
        status: 'In Service (ON)',
        notes: 'मुख्य 33 kV सफाळे इनकमर बिलींग व लॉस कॅल्क्युलेशन मीटर.'
      },
      {
        id: 'm_tf1hv',
        bay: 'T/F NO. 1 H.V. SIDE',
        name: 'Energy Meter — T/F NO. 1 H.V. SIDE',
        make: 'SECURE Premier 300 (E3M054)',
        serialNo: 'X1095238',
        year: '2014',
        spec: 'CT Ratio: 600/300/1-1 A | MF: 900',
        status: 'In Service (ON)',
        notes: 'पॉवर ट्रान्सफॉर्मर नं. 1 HV मीटर.'
      },
      {
        id: 'm_tf2hv',
        bay: 'T/F NO. 2 H.V. SIDE',
        name: 'Energy Meter — T/F NO. 2 H.V. SIDE',
        make: 'SECURE Premier 300 (E3M054)',
        serialNo: 'X1095384',
        year: '2014',
        spec: 'CT Ratio: 400/200/100/1-1-1 A | MF: 600',
        status: 'In Service (ON)',
        notes: 'पॉवर ट्रान्सफॉर्मर नं. 2 HV मीटर.'
      },
      {
        id: 'm_tf1lv',
        bay: 'T/F NO. 1 L.V. SIDE',
        name: 'Energy Meter — T/F NO. 1 L.V. SIDE',
        make: 'SECURE Premier 551',
        serialNo: 'XD596070',
        year: '2014',
        spec: 'CT Ratio: 400/200/5-5 A | MF: 80',
        status: 'In Service (ON)',
        notes: '11 kV इनकमर L.V. 1 मीटर.'
      },
      {
        id: 'm_tf2lv',
        bay: 'T/F NO. 2 L.V. SIDE',
        name: 'Energy Meter — T/F NO. 2 L.V. SIDE',
        make: 'SECURE Premier 551',
        serialNo: 'X0400243',
        year: '2014',
        spec: 'CT Ratio: 600/300/5-5 A | MF: 60',
        status: 'In Service (ON)',
        notes: '11 kV इनकमर L.V. 2 मीटर.'
      },
      {
        id: 'm_201',
        bay: 'Bay 201 (11 KV PARGAON)',
        name: 'Energy Meter — 11 KV PARGAON FDR (201)',
        make: 'SECURE Premier 551 (S3E651)',
        serialNo: 'M32450003002',
        year: '2021',
        spec: 'CT Ratio: 400/200/5-5 A | MF: 40',
        status: 'In Service (ON)',
        notes: 'पारगाव फिडर बे 201.'
      },
      {
        id: 'm_202',
        bay: 'Bay 202 (SPARE)',
        name: 'Energy Meter — SPARE BAY (202)',
        make: 'SECURE Premier 250 (E3M055)',
        serialNo: 'MSP46202',
        year: '2014',
        spec: 'CT Ratio: 400/200/5-5 A | MF: 40',
        status: 'Spare / Standby',
        notes: 'राखीव (Spare) फिडर बे 202 मीटर.'
      },
      {
        id: 'm_203',
        bay: 'Bay 203 (11 KV NAVGHAR)',
        name: 'Energy Meter — 11 KV NAVGHAR FDR (203)',
        make: 'SECURE Premier 551',
        serialNo: 'M32450003001',
        year: '2021',
        spec: 'CT Ratio: 400/200/5-5 A | MF: 40',
        status: 'In Service (ON)',
        notes: 'नवघर फिडर बे 203.'
      },
      {
        id: 'm_204',
        bay: 'Bay 204 (11 KV D.F.C.C.)',
        name: 'Energy Meter — 11 KV D.F.C.C. RAILWAY EXPRESS (204)',
        make: 'SECURE Premier 551',
        serialNo: 'M32450003452',
        year: '2021',
        spec: 'CT Ratio: 400/200/5-5 A | MF: 40',
        status: 'In Service (ON)',
        notes: 'रेल्वे एक्सप्रेस फिडर बे 204.'
      },
      {
        id: 'm_205',
        bay: 'Bay 205 (11 KV SAPHALA)',
        name: 'Energy Meter — 11 KV SAPHALA FDR (205)',
        make: 'SECURE Premier 551',
        serialNo: 'M32450003003',
        year: '2021',
        spec: 'CT Ratio: 400/200/5-5 A | MF: 40',
        status: 'In Service (ON)',
        notes: 'सफाळा फिडर बे 205.'
      },
      {
        id: 'm_206',
        bay: 'Bay 206 (SPARE)',
        name: 'Energy Meter — SPARE BAY (206)',
        make: 'SECURE',
        serialNo: 'XD502705',
        year: '2014',
        spec: 'CT Ratio: 400/200/5-5 A | MF: 40',
        status: 'Spare / Standby',
        notes: 'राखीव (Spare) फिडर बे 206 मीटर.'
      },
      {
        id: 'm_sst',
        bay: '63 KVA Station T/F (DTC)',
        name: 'Substation Auxiliary Meter (DTC)',
        make: 'HPL',
        serialNo: 'M22440014920',
        year: '2022',
        spec: 'CT Ratio: 50/5 A | MF: 10',
        status: 'In Service (ON)',
        notes: 'उपकेंद्र स्व-वापर (Station Transformer) मीटर.'
      },
      {
        id: 'm_sec',
        bay: 'Section Office / Metering',
        name: 'Section Meter',
        make: 'SCHNEIDER',
        serialNo: 'M12530092771',
        year: '2022',
        spec: 'Ref / Consumer No: 5125009168',
        status: 'In Service (ON)',
        notes: 'सेक्शन ऑफिस मीटर.'
      },

      // === BATTERY CHARGER & CAPACITOR BANKS ===
      {
        id: 'aux_bat',
        bay: 'Battery Room',
        name: 'Float cum Boost Battery Charger & 30V DC Bank',
        make: 'AMCON Power Industries (Tasgaon)',
        serialNo: '14/1463',
        year: '2014',
        spec: 'Input: 240V AC 1-Ph 50Hz | Output: 30V DC (Float) & 42V DC (Boost), 10 A | Max Temp: 50°C',
        status: 'In Service (ON)',
        notes: 'सर्व 30V DC VCB ट्रिपिंग/क्लोजिंग कॉइल्स, रिले व पॅनल इंडिकेशनसाठी (5 बॅटरी × 3 सेल्स = 15 सेल्स).'
      },
      {
        id: 'aux_cap',
        bay: '11kV Bus Left & Right',
        name: '11 kV Capacitor Banks (No. 1 & No. 2)',
        make: 'Meher / Epcos',
        serialNo: 'CAP-11KV-2X600',
        year: '2014',
        spec: '2 × 600 kVAr, 11 kV (VCB S/N: SRA-1224-12 व SRA-1229-14 सह)',
        status: 'In Service (ON)',
        notes: 'पॉवर फॅक्टर सुधारणेसाठी कार्यरत.'
      },

      // === KEY PROTECTION RELAYS (PANEL-WISE CONCISE SUMMARY) ===
      {
        id: 'rly_cr1',
        bay: 'C&R PANEL 1 (T/F-1)',
        name: 'Protection Relays — C&R Panel 1',
        make: 'AASHIDA & JVS',
        serialNo: 'OC/EF: 25E241A0518',
        year: '2025',
        spec: 'OC/EF: AASHIDA ADR241A (TMS 0.15s) | Master: JVS JRV181 | Aux: JVS JRV161 (×3)',
        status: 'Tested OK',
        notes: 'शेवटची तपासणी: 12-02-2026 (Passed).'
      },
      {
        id: 'rly_cr2',
        bay: 'C&R PANEL 2 (T/F-2)',
        name: 'Protection Relays — C&R Panel 2',
        make: 'AASHIDA & JVS',
        serialNo: 'OC/EF: 21C141A0234 | Master: 14-0377/12',
        year: '2021',
        spec: 'OC/EF: AASHIDA ADR141A (TMS 0.20s) | Master: JVS JRV181 | Aux: JVS JRV161 (×3)',
        status: 'Tested OK',
        notes: 'शेवटची तपासणी: 18-03-2026 (Passed).'
      },
      {
        id: 'rly_cap1',
        bay: 'C&R PANEL CAP BANK 1',
        name: 'Protection Relays — Cap Bank 1',
        make: 'AVANA',
        serialNo: 'NPV122',
        year: '2014',
        spec: 'UV/OV: AVANA NPV122 (0.30s) | Master Trip: AVANA',
        status: 'तपासणी आवश्यक',
        notes: 'Retest Due: 15-05-2026.'
      },
      {
        id: 'rly_cap2',
        bay: 'C&R PANEL CAP BANK 2',
        name: 'Protection Relays — Cap Bank 2',
        make: 'AVANA',
        serialNo: 'NPV122 / NPA122U',
        year: '2014',
        spec: 'UV/OV: AVANA NPV122 | Unbalanced: AVANA NPA122U | Master Trip: AVANA',
        status: 'In Service (ON)',
        notes: 'कॅपॅसिटर बँक नं. 2 प्रोटेक्शन रिले संच.'
      },
      {
        id: 'rly_lv1',
        bay: 'L.V. 1 REMOTE PANEL',
        name: 'Protection Relays — L.V. 1 Panel',
        make: 'AASHIDA',
        serialNo: 'OC/EF: 21F141A0004 | Master: 10LJH566',
        year: '2021',
        spec: 'OC/EF: AASHIDA ADR141A | Master Trip: AASHIDA AVAJH13',
        status: 'In Service (ON)',
        notes: '11 kV इनकमर L.V. 1 प्रोटेक्शन रिले.'
      },
      {
        id: 'rly_lv2',
        bay: 'L.V. 2 REMOTE PANEL',
        name: 'Protection Relays — L.V. 2 Panel',
        make: 'AASHIDA & JVS',
        serialNo: 'OC/EF: 21F141A0010 | Master: 133668127',
        year: '2021',
        spec: 'OC/EF: AASHIDA ADR141A | Master Trip: JVS JRV181',
        status: 'In Service (ON)',
        notes: '11 kV इनकमर L.V. 2 प्रोटेक्शन रिले.'
      },
      {
        id: 'rly_201',
        bay: 'PARGAON 201 REMOTE PANEL',
        name: 'Protection Relays — Pargaon (201)',
        make: 'AASHIDA',
        serialNo: 'OC/EF: 21C141A0231 | Master: 21IJH130148',
        year: '2021',
        spec: 'OC/EF: AASHIDA ADR141A | Master Trip: AASHIDA AVAJH13',
        status: 'In Service (ON)',
        notes: '11 kV पारगाव फिडर (201) प्रोटेक्शन रिले.'
      },
      {
        id: 'rly_203',
        bay: 'NAVGHAR 203 REMOTE PANEL',
        name: 'Protection Relays — Navghar (203)',
        make: 'AASHIDA & JVS',
        serialNo: 'Master: 133668138',
        year: '2021',
        spec: 'OC/EF: AASHIDA ADR241A | Master Trip: JVS JRV181',
        status: 'In Service (ON)',
        notes: '11 kV नवघर फिडर (203) प्रोटेक्शन रिले.'
      },
      {
        id: 'rly_204',
        bay: 'DFCCIL 204 REMOTE PANEL',
        name: 'Protection Relays — DFCCIL (204)',
        make: 'STELMEC',
        serialNo: 'OC/EF: 14C19101044 | Master: JH22100026',
        year: '2022',
        spec: 'OC/EF: STELMEC SLR140C | Master Trip: STELMEC SLRJH13',
        status: 'In Service (ON)',
        notes: '11 kV रेल्वे एक्सप्रेस फिडर (204) प्रोटेक्शन रिले.'
      },
      {
        id: 'rly_205',
        bay: 'SAPHALA 205 REMOTE PANEL',
        name: 'Protection Relays — Saphala (205)',
        make: 'AASHIDA & JVS',
        serialNo: 'OC/EF: 21F141A0034 | Master: 133668122',
        year: '2021',
        spec: 'OC/EF: AASHIDA ADR141A | Master Trip: JVS JRV181',
        status: 'In Service (ON)',
        notes: '11 kV सफाळा फिडर (205) प्रोटेक्शन रिले.'
      },
      {
        id: 'rly_spare',
        bay: 'SPARE BAYS 202 & 206',
        name: 'Protection Relays — Spare Bays (202 & 206)',
        make: 'AASHIDA & JVS',
        serialNo: '202: 10A1B053 / 133668140 | 206: 1333668115',
        year: '2014',
        spec: 'Bay 202: AASHIDA ADR241A + JVS JRV181 | Bay 206: JVS JRV181',
        status: 'Spare / Standby',
        notes: 'राखीव (Spare) बे 202 व 206 रिले संच.'
      }
    ]
  };
}

/**
 * Detects whether a stored NameplateStore still holds the old sample/placeholder data
 * (Crompton Greaves / T-5MVA-284619-01 / ABB-33V-01) so we can safely auto-upgrade it once
 * without overwriting any future real edits made by Admin.
 */
export function isLegacyPlaceholderNameplates(np?: NameplateStore | null): boolean {
  if (!np || !Array.isArray(np.transformers) || np.transformers.length === 0) {
    return true;
  }
  const tf1 = np.transformers.find((t) => t.id === 'tf_1');
  const vcb1 = np.vcbs?.find((v) => v.id === 'vcb_33_1');
  if (tf1?.serialNo === 'T-5MVA-284619-01' || tf1?.make?.includes('Crompton Greaves')) {
    return true;
  }
  if (vcb1?.serialNo === 'ABB-33V-01') {
    return true;
  }
  return false;
}

export function upgradeSartodiNameplates(
  subId: string,
  existing?: NameplateStore | null
): NameplateStore {
  if (subId === 'sub_284619' && isLegacyPlaceholderNameplates(existing)) {
    return createRealSartodiNameplates();
  }
  return existing || createRealSartodiNameplates();
}

export function needsRealNameplatesCloudSync(
  subId: string,
  remoteNp?: NameplateStore | null
): boolean {
  return subId === 'sub_284619' && isLegacyPlaceholderNameplates(remoteNp);
}
