import { LineTabs } from './LineTabs';
import { ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Panel, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useEffect, useState } from 'react';
import { api, reportClientError, type ModeMapMeta, type ModeMapFull } from '../api';
import { NODE_TYPES, EDGE_TYPES } from './modeMapRegistry';
import { useViewerFit } from './modeMap/useViewerFit';
import { ClientWheelProvider, type ClientModeMap } from './modeMap/ClientWheelProvider';
import { toFlowNodes, toFlowEdges } from './modeMapFlow';
import { ModeMapLegend } from './ModeMapLegend';
import { ModeMapSkeleton } from './modeMap/ModeMapSkeleton';
import { MMIcon } from './modeMapIcons';
import { PaperEmpty } from './art/PaperEmpty';
import { useTr } from '../utils/addressForm';
import '../styles/sheet-modemap.css';

function Canvas({ map }: { map: ModeMapFull }) {
  const { zoomIn, zoomOut } = useReactFlow();
  const { showAll } = useViewerFit();
  const [legend, setLegend] = useState(false);
  return (
    <ReactFlow
      defaultNodes={toFlowNodes(map.nodes)} defaultEdges={toFlowEdges(map.edges)}
      nodeTypes={NODE_TYPES as never} edgeTypes={EDGE_TYPES}
      nodesDraggable={false} nodesConnectable={false} elementsSelectable={false}
      minZoom={0.2} proOptions={{ hideAttribution: true }} className="mm2-view"
    >
      <Background variant={BackgroundVariant.Dots} color="rgba(var(--fg-rgb),0.16)" gap={22} size={1.5} />
      <Panel position="top-left">
        <div className="ds-card mm2-toolbar">
          <ViewBtn onClick={() => zoomOut()}><MMIcon name="minus" size={17} /></ViewBtn>
          <ViewBtn onClick={() => zoomIn()}><MMIcon name="plus" size={17} /></ViewBtn>
          <ViewBtn onClick={showAll}><MMIcon name="fit" size={17} /></ViewBtn>
          <ViewBtn onClick={() => setLegend(l => !l)} active={legend}><MMIcon name="info" size={17} /></ViewBtn>
        </div>
      </Panel>
      {map.nodes.length === 0 && <div className="mm2-canvas-empty"><PaperEmpty title="Карта пока пуста">Фигуры появятся здесь, когда карту наполнят.</PaperEmpty></div>}
      {legend && <Panel position="bottom-left"><ModeMapLegend onClose={() => setLegend(false)} /></Panel>}
    </ReactFlow>
  );
}

function ViewBtn({ children, onClick, active }: { children: React.ReactNode; onClick: () => void; active?: boolean }) {
  return <button onClick={onClick} aria-pressed={active} className={`ds-btn ds-btn--icon mm2-tb-btn${active ? ' is-active' : ''}`}>{children}</button>;
}

/** Карта только для чтения: раздел клиента и список карт терапевта на телефоне (ModeMapPhoneList). */
export const ModeMapReadOnly = ({ map }: { map: ClientModeMap }) => (
  <ReactFlowProvider><ClientWheelProvider ratings={map.needRatings}><Canvas map={map} /></ClientWheelProvider></ReactFlowProvider>);

const reportViewerFailure = (what: string, error: unknown) => reportClientError({ message: `mode map viewer: ${what} load failed`, section: 'modeMap.viewer', error });

/** Read-only viewer of the client's own mode maps. */
export function ModeMapViewer() {
  const tr = useTr();
  const [maps, setMaps] = useState<ModeMapMeta[]>([]);
  const [active, setActive] = useState<ClientModeMap | null>(null);
  const [loading, setLoading] = useState(true);
  // Сбой ≠ пусто: отказ списка — не «Карты режимов пока нет», отказ карты — не пустой холст.
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api.listMyModeMaps()
      .then(list => { setMaps(list); if (list.length) void select(list[0].id); else setLoading(false); }) // select ловит сбой сам
      .catch((e: unknown) => { setFailed(true); setLoading(false); reportViewerFailure('list', e); });
  }, []);

  async function select(id: number) {
    setLoading(true);
    setFailed(false);
    try { setActive(await api.getMyModeMap(id)); } catch (e) { setFailed(true); reportViewerFailure('map', e); } finally { setLoading(false); }
  }

  if (!loading && !failed && maps.length === 0) {
    return (
      <div className="mm2-center">
        <PaperEmpty title="Карты режимов пока нет">Терапевт создаёт её на сессии — она появится здесь.</PaperEmpty>
      </div>
    );
  }

  return (
    <div className="mm2-fill">
      {maps.length > 1 && (
        <div className="mm2-bar">
          <LineTabs tabs={maps.map(m => ({ id: String(m.id), label: m.title }))} value={String(active?.id)}
            onPick={id => void select(Number(id))} label="Карты режимов" look="scroll" />
        </div>
      )}
      {failed && (
        <p role="alert" className="mm2-create-err">
          {tr('Не удалось загрузить карту режимов. Проверь соединение и попробуй ещё раз', 'Не удалось загрузить карту режимов. Проверьте соединение и попробуйте ещё раз')}
        </p>
      )}
      <div className="mm2-view-body">
        {loading && <div className="mm2-view-load"><ModeMapSkeleton /></div>}
        {active && <ModeMapReadOnly key={active.id} map={active} />}
      </div>
    </div>
  );
}
