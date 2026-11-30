import React from 'react';
import {
  fmtSheetNum,
  fmtSheetPct,
  OfficialLossSheetData
} from '../../utils/lossSheetPdf';

interface OfficialLossSheetTableProps {
  data: OfficialLossSheetData;
}

export const OfficialLossSheetTable: React.FC<OfficialLossSheetTableProps> = ({
  data
}) => {
  const m = data.meters;
  const L = data.losses;
  const S = data.summary;

  const renderMeterCols = (id: string, rowCls: string) => {
    const entry = m[id];
    const diffCls = id === 'sst' ? 'c-dkg' : 'c-or';
    const mfCls = id === 'sst' ? 'c-dkg' : rowCls;
    const consCls = id === 'sst' ? 'c-dkg' : 'c-or';
    return (
      <>
        <td className={rowCls}>{entry?.label || ''}</td>
        <td className={rowCls}>{fmtSheetNum(entry?.initial, 2)}</td>
        <td className={rowCls}>{fmtSheetNum(entry?.final, 2)}</td>
        <td className={diffCls}>{fmtSheetNum(entry?.diff, 2)}</td>
        <td className={mfCls}>{entry ? entry.mf : ''}</td>
        <td className={consCls}>{fmtSheetNum(entry?.cons, 2)}</td>
      </>
    );
  };

  return (
    <div className="official-loss-sheet overflow-x-auto">
      <table className="mm loss-sheet-tbl">
        <thead>
          <tr>
            <th colSpan={10} className="c-hd t-red t-big">
              {data.stationTitle}
            </th>
          </tr>
          <tr>
            <th colSpan={10} className="c-hd t-blue t-mid">
              {data.subtitle}
            </th>
          </tr>
          <tr>
            <th className="c-cy">LOSS</th>
            <th className="c-cy">LOSS IN %</th>
            <th className="c-cy">FEEDER NAME</th>
            <th className="c-cy">
              INITIAL
              <br />
              READING
            </th>
            <th className="c-cy">
              FINAL
              <br />
              READING
            </th>
            <th className="c-cy">DIFFERENCE</th>
            <th className="c-cy">M.F.</th>
            <th className="c-cy">CONSUMPTION</th>
            <th colSpan={2} className="c-cy">
              SUMMARY
            </th>
          </tr>
          <tr>
            <th className="c-cy" />
            <th className="c-cy" />
            <th className="c-cy" />
            <th className="c-cy text-[10.5px]">{data.initialHeader}</th>
            <th className="c-cy text-[10.5px]">{data.finalHeader}</th>
            <th className="c-cy" />
            <th className="c-cy" />
            <th className="c-cy" />
            <th className="c-cy">SUM</th>
            <th className="c-cy">CALCULATION</th>
          </tr>
        </thead>
        <tbody>
          {/* T/F 1 Block (Yellow) */}
          <tr>
            <td className="c-ye">H.V. VS L.V. SIDE</td>
            <td className="c-ye">{fmtSheetPct(L[0]?.pct)}</td>
            {renderMeterCols('hv1', 'c-ye')}
            <td className="c-pk">TOTAL OF H.V.</td>
            <td className="c-ye">{fmtSheetNum(L[0]?.diff, 2)}</td>
          </tr>
          <tr>
            <td className="c-ye">H.V. VS O/G FDR</td>
            <td className="c-ye">{fmtSheetPct(L[1]?.pct)}</td>
            {renderMeterCols('lv1', 'c-ye')}
            <td className="c-pk">{fmtSheetNum(S.HV, 2)}</td>
            <td className="c-ye">{fmtSheetNum(L[1]?.diff, 2)}</td>
          </tr>
          <tr>
            <td className="c-ye">L.V. VS O/G FDR</td>
            <td className="c-ye">{fmtSheetPct(L[2]?.pct)}</td>
            {renderMeterCols('saphala', 'c-ye')}
            <td className="c-gn">
              TOTAL OF T/F 1
              <br />
              O/G FDR
            </td>
            <td className="c-ye">{fmtSheetNum(L[2]?.diff, 2)}</td>
          </tr>
          <tr>
            <td className="c-ye" />
            <td className="c-ye" />
            {renderMeterCols('dfcc', 'c-ye')}
            <td className="c-gn">{fmtSheetNum(S.T1O, 2)}</td>
            <td className="c-ye" />
          </tr>

          {/* T/F 2 Block (Green) */}
          <tr>
            <td className="c-gr">H.V. VS L.V. SIDE</td>
            <td className="c-gr">{fmtSheetPct(L[3]?.pct)}</td>
            {renderMeterCols('hv2', 'c-gr')}
            <td className="c-sb">TOTAL OF L.V.</td>
            <td className="c-gr">{fmtSheetNum(L[3]?.diff, 2)}</td>
          </tr>
          <tr>
            <td className="c-gr">H.V. VS O/G FDR</td>
            <td className="c-gr">{fmtSheetPct(L[4]?.pct)}</td>
            {renderMeterCols('lv2', 'c-gr')}
            <td className="c-sb">{fmtSheetNum(S.LV, 2)}</td>
            <td className="c-gr">{fmtSheetNum(L[4]?.diff, 2)}</td>
          </tr>
          <tr>
            <td className="c-gr">L.V. VS O/G FDR</td>
            <td className="c-gr">{fmtSheetPct(L[5]?.pct)}</td>
            {renderMeterCols('pargaon', 'c-gr')}
            <td className="c-mg">
              TOTAL OF T/F 2
              <br />
              O/G FDR
            </td>
            <td className="c-gr">{fmtSheetNum(L[5]?.diff, 2)}</td>
          </tr>
          <tr>
            <td className="c-gr" />
            <td className="c-gr" />
            {renderMeterCols('navghar', 'c-gr')}
            <td className="c-mg">{fmtSheetNum(S.T2O, 2)}</td>
            <td className="c-gr" />
          </tr>

          {/* Incomer Block (Orange) */}
          <tr>
            <td className="c-or">INC. VS H.V. SIDE</td>
            <td className="c-or">{fmtSheetPct(L[6]?.pct)}</td>
            {renderMeterCols('inc', 'c-or')}
            <td className="c-db">TOTAL OF ALL O/G</td>
            <td className="c-or">{fmtSheetNum(L[6]?.diff, 2)}</td>
          </tr>
          <tr>
            <td className="c-or">INC. VS O/G FDR</td>
            <td className="c-or">{fmtSheetPct(L[7]?.pct)}</td>
            <td className="c-or" />
            <td className="c-or" />
            <td className="c-or" />
            <td className="c-or">0</td>
            <td className="c-or" />
            <td className="c-or" />
            <td className="c-db">{fmtSheetNum(S.OG, 2)}</td>
            <td className="c-or">{fmtSheetNum(L[7]?.diff, 2)}</td>
          </tr>
          <tr>
            <td className="c-or">INC. VS L.V. FDR</td>
            <td className="c-or">{fmtSheetPct(L[8]?.pct)}</td>
            <td className="c-or" />
            <td className="c-or" />
            <td className="c-or" />
            <td className="c-or">0</td>
            <td className="c-or" />
            <td className="c-or" />
            <td className="c-or" />
            <td className="c-or">{fmtSheetNum(L[8]?.diff, 2)}</td>
          </tr>

          {/* Substation T/F Block (Grey) */}
          <tr>
            <td className="c-dkg">SUBSTATION T/F</td>
            <td className="c-dkg" />
            {renderMeterCols('sst', 'c-dkg')}
            <td className="c-dkg" />
            <td className="c-dkg" />
          </tr>
        </tbody>
      </table>
      {data.periodBanner && (
        <div className="mt-1.5 text-[11px] font-bold text-right text-black">
          {data.periodBanner}
        </div>
      )}
    </div>
  );
};
