import React from 'react';
import { GitBranch, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import { RevisionFlowchart, FlowchartNode } from '../types/math';
import { MathText } from './MathText';

interface FlowchartViewProps {
  flowchart: RevisionFlowchart;
}

const NODE_STYLES: Record<
  FlowchartNode['type'],
  { bg: string; border: string; badge: string; badgeText: string }
> = {
  start: {
    bg: 'bg-indigo-50/90',
    border: 'border-indigo-400',
    badge: 'START',
    badgeText: 'text-indigo-700 bg-indigo-100',
  },
  decision: {
    bg: 'bg-amber-50/90',
    border: 'border-amber-400',
    badge: 'CHECK',
    badgeText: 'text-amber-800 bg-amber-100',
  },
  method: {
    bg: 'bg-emerald-50/90',
    border: 'border-emerald-400',
    badge: 'METHOD',
    badgeText: 'text-emerald-800 bg-emerald-100',
  },
  formula: {
    bg: 'bg-sky-50/90',
    border: 'border-sky-400',
    badge: 'FORMULA',
    badgeText: 'text-sky-800 bg-sky-100',
  },
  warning: {
    bg: 'bg-rose-50/90',
    border: 'border-rose-400',
    badge: 'PITFALL',
    badgeText: 'text-rose-800 bg-rose-100',
  },
};

export const FlowchartView: React.FC<FlowchartViewProps> = ({ flowchart }) => {
  const maxRow = Math.max(...flowchart.nodes.map((n) => n.row), 0);
  const cols = flowchart.columns || 3;

  const colWidth = 260;
  const colGap = 32;
  const rowHeight = 116;
  const rowGap = 44;
  const padX = 24;
  const padY = 24;

  const svgWidth = padX * 2 + cols * colWidth + (cols - 1) * colGap;
  const svgHeight = padY * 2 + (maxRow + 1) * rowHeight + maxRow * rowGap;

  const nodePos = (node: FlowchartNode) => {
    const x = padX + node.col * (colWidth + colGap);
    const y = padY + node.row * (rowHeight + rowGap);
    return {
      x,
      y,
      cx: x + colWidth / 2,
      cy: y + rowHeight / 2,
      top: y,
      bottom: y + rowHeight,
      left: x,
      right: x + colWidth,
    };
  };

  const nodeMap = new Map(flowchart.nodes.map((n) => [n.id, n]));

  return (
    <div className="flowchart-card">
      <div className="flowchart-header">
        <div className="flowchart-title-group">
          <span className="flowchart-icon-pill">
            <GitBranch size={18} />
          </span>
          <div>
            <h3>{flowchart.title}</h3>
            <p>{flowchart.subtitle}</p>
          </div>
        </div>
        <div className="flowchart-legend">
          <span className="legend-pill legend-start">Start</span>
          <span className="legend-pill legend-decision">Decision</span>
          <span className="legend-pill legend-method">Method</span>
          <span className="legend-pill legend-formula">Formula</span>
          <span className="legend-pill legend-warning">Watch Out</span>
        </div>
      </div>

      <div className="flowchart-scroll">
        <div
          className="flowchart-canvas"
          style={{ width: `${svgWidth}px`, height: `${svgHeight}px` }}
        >
          <svg
            className="flowchart-svg"
            width={svgWidth}
            height={svgHeight}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          >
            <defs>
              <marker
                id="flow-arrow"
                markerWidth="10"
                markerHeight="10"
                refX="8"
                refY="3"
                orient="auto"
                markerUnits="strokeWidth"
              >
                <path d="M0,0 L0,6 L9,3 z" fill="#64748b" />
              </marker>
            </defs>

            {flowchart.edges.map((edge, idx) => {
              const fromNode = nodeMap.get(edge.from);
              const toNode = nodeMap.get(edge.to);
              if (!fromNode || !toNode) return null;

              const a = nodePos(fromNode);
              const b = nodePos(toNode);

              let startX = a.cx;
              let startY = a.bottom;
              let endX = b.cx;
              let endY = b.top - 4;

              if (fromNode.row === toNode.row) {
                if (fromNode.col < toNode.col) {
                  startX = a.right;
                  startY = a.cy;
                  endX = b.left - 4;
                  endY = b.cy;
                } else {
                  startX = a.left;
                  startY = a.cy;
                  endX = b.right + 4;
                  endY = b.cy;
                }
              }

              const midY = (startY + endY) / 2;
              const pathD =
                fromNode.row === toNode.row
                  ? `M ${startX} ${startY} L ${endX} ${endY}`
                  : `M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`;

              const labelX = (startX + endX) / 2;
              const labelY = (startY + endY) / 2;

              return (
                <g key={idx}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    markerEnd="url(#flow-arrow)"
                  />
                  {edge.label && (
                    <g transform={`translate(${labelX}, ${labelY})`}>
                      <rect
                        x={-edge.label.length * 3.8 - 8}
                        y={-10}
                        width={edge.label.length * 7.6 + 16}
                        height={20}
                        rx={10}
                        fill="#ffffff"
                        stroke="#cbd5e1"
                        strokeWidth="1"
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="11"
                        fontWeight="600"
                        fill="#334155"
                      >
                        {edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {flowchart.nodes.map((node) => {
            const pos = nodePos(node);
            const style = NODE_STYLES[node.type];
            return (
              <div
                key={node.id}
                className={`flow-node flow-node-${node.type}`}
                style={{
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  width: `${colWidth}px`,
                  height: `${rowHeight}px`,
                }}
              >
                <div className="flow-node-top">
                  <span className={`flow-badge flow-badge-${node.type}`}>
                    {node.type === 'warning' && <AlertTriangle size={11} />}
                    {style.badge}
                  </span>
                </div>
                <div className="flow-node-label">
                  <MathText text={node.label} />
                </div>
                {node.sublabel && (
                  <div className="flow-node-sublabel">
                    <MathText text={node.sublabel} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {flowchart.quickChecklist.length > 0 && (
        <div className="flowchart-checklist">
          <div className="checklist-title">
            <Sparkles size={16} />
            <span>Last-Minute Exam Checklist</span>
          </div>
          <ul>
            {flowchart.quickChecklist.map((item, idx) => (
              <li key={idx}>
                <CheckCircle2 size={15} className="checklist-icon" />
                <span>
                  <MathText text={item} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
