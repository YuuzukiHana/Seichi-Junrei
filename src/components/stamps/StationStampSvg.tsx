import * as React from 'react';
import { STAMP_DESIGN_CATALOG, STAMP_DESIGN_LIST } from '../../types/stamps';
import type { StampDesignId } from '../../types/stamps';

export interface StationStampSvgProps {
  designId: StampDesignId;
  size?: number;
  faded?: boolean;
  showTexture?: boolean;
  className?: string;
}

const INK = 'currentColor';
const MINCHO = '"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","Songti SC",serif';

interface ArtworkProps {
  uid: string;
}

function Inscription({
  x = 120,
  y,
  size,
  width,
  children,
  latin = false,
}: {
  x?: number;
  y: number;
  size: number;
  width: number;
  children: string;
  latin?: boolean;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fill={INK}
      stroke="none"
      fontFamily={latin ? 'Georgia,"Times New Roman",serif' : MINCHO}
      fontSize={size}
      fontWeight="700"
      textLength={width}
      lengthAdjust="spacingAndGlyphs"
    >
      {children}
    </text>
  );
}

function ArcInscription({
  id,
  d,
  children,
  size = 12,
  spacing = 1.5,
  japanese = false,
}: {
  id: string;
  d: string;
  children: string;
  size?: number;
  spacing?: number;
  japanese?: boolean;
}) {
  return (
    <>
      <defs><path id={id} d={d} /></defs>
      <text
        fill={INK}
        stroke="none"
        fontFamily={japanese ? MINCHO : 'Georgia,"Times New Roman",serif'}
        fontWeight="700"
        fontSize={size}
        letterSpacing={spacing}
        textAnchor="middle"
      >
        <textPath href={`#${id}`} startOffset="50%">
          {children}
        </textPath>
      </text>
    </>
  );
}

function Spark({
  x,
  y,
  r = 5,
}: {
  x: number;
  y: number;
  r?: number;
}) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${r / 5})`}
      d="M0 -6L1.4 -1.4L5 0L1.4 1.4L0 6L-1.4 1.4L-5 0L-1.4 -1.4Z"
      fill={INK}
      stroke="none"
    />
  );
}

function Flower({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} strokeWidth="1.6">
      {Array.from({ length: 5 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${i * 72})`}
          d="M0 -1C-5 -4 -4 -9 0 -9C4 -9 5 -4 0 -1Z"
        />
      ))}
      <circle r="1.7" fill={INK} stroke="none" />
    </g>
  );
}

function Snowflake({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 15})`} strokeWidth="1.8">
      {Array.from({ length: 6 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${i * 60})`}
          d="M0 0V-15M-4 -13L0 -9L4 -13M-3 -7L0 -4L3 -7"
        />
      ))}
      <circle r="2.7" />
    </g>
  );
}

function TokyoShimokita({ uid }: ArtworkProps) {
  return (
    <>
      <circle cx="120" cy="120" r="111" strokeWidth="5.5" />
      <circle cx="120" cy="120" r="103" strokeWidth="1.8" />
      <circle cx="120" cy="120" r="99" strokeWidth="1.5" strokeDasharray="1 5.5" />
      <ArcInscription
        id={`${uid}-tokyo`}
        d="M34 123A86 86 0 0 1 206 123"
        size={12.4}
        spacing={1.9}
      >
        TOKYO · SHIMOKITAZAWA
      </ArcInscription>

      <g strokeWidth="2.2">
        <path d="M34 151V126H43V112H51V151M113 102V85H123V112H130V152M177 151V120H187V106H193V132H200V151" />
        <path d="M38 131H43M38 139H43M46 118H49M117 91H120M117 98H120M182 126H186M190 113H193M190 120H193" strokeWidth="1.6" />
        <path d="M35 151H201" strokeWidth="3" />
      </g>

      <g strokeWidth="2.4">
        <path d="M81 49V67M78 56H84M76 63H86" />
        <path d="M77 67H85L88 89L94 111L102 133L114 151H101Q89 132 81 131Q73 132 61 151H48L60 133L68 111L74 89Z" />
        <path d="M75 70L86 83L74 91L90 105L69 117L96 128M85 70L75 83L88 91L72 105L93 117L66 128" strokeWidth="1.55" />
        <path d="M69 88H93V94H69ZM61 111H101V117H61ZM55 129H107V134H55Z" fill={INK} stroke="none" />
        <path d="M64 150Q81 122 98 150M52 146L59 138M110 146L103 138" />
        <path d="M81 102V109M76 102V109M86 102V109" strokeWidth="1.3" />
      </g>

      <g transform="translate(146 121) rotate(32)" strokeWidth="2.1">
        <path
          fill={INK}
          fillRule="evenodd"
          stroke="none"
          d="M-6 -23L-7 -67L-11 -72L-7 -85L6 -83L9 -72L5 -66L5 -21Q11 -18 16 -25Q18 -30 22 -29Q26 -22 20 -13Q16 -8 21 -2Q32 9 22 23Q13 34 -4 32Q-25 32 -29 17Q-32 5 -20 -5Q-14 -10 -17 -18Q-20 -27 -15 -30Q-10 -22 -6 -23ZM-15 4L11 4L11 10L-15 10ZM-12 15L7 15L7 19L-12 19ZM-3 -63L2 -63L2 -16L-3 -16Z"
        />
        <path d="M-9 -79H-14M-10 -73H-14M7 -78H12M7 -72H12M-7 -67H-12M5 -65H10" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M-5 ${-58 + i * 5}H4`} strokeWidth="1.25" />
        ))}
        <path d="M-1 -63V27M2 -63V26" strokeWidth=".8" />
        <path d="M18 17Q26 24 24 32Q19 43 32 43" strokeWidth="2.8" />
      </g>

      <g strokeWidth="2">
        <path d="M32 155H208M36 161H204M41 166H199" />
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M${42 + i * 12.7} 155l4 6`} strokeWidth="1.7" />
        ))}
        <path d="M47 168V179M53 168V183M87 168V181M94 168V179M143 168V179M150 168V181M186 168V182M193 168V178" strokeWidth="4" />
        <path d="M53 176Q69 165 87 176M94 176Q118 165 143 176M150 176Q168 165 186 176" />
      </g>

      <Spark x={113} y={65} r={5} />
      <Spark x={44} y={100} r={4} />
      <Spark x={196} y={94} r={4.5} />
      <Inscription y={201} size={16} width={108}>東京・下北沢</Inscription>
      <path d="M89 208Q120 215 151 208" strokeWidth="1.7" />
    </>
  );
}

function ChichibuBridge({ uid }: ArtworkProps) {
  return (
    <>
      <ellipse cx="120" cy="120" rx="112" ry="87" strokeWidth="5" />
      <ellipse cx="120" cy="120" rx="105" ry="80" strokeWidth="1.7" />
      <ArcInscription id={`${uid}-chichibu`} d="M30 119A90 66 0 0 1 210 119" size={11.5} spacing={2.3}>
        CHICHIBU · BUKO
      </ArcInscription>

      <path d="M27 108Q44 96 59 99L77 85L92 91L117 65L125 69L140 63L153 75L161 78L170 90L186 94L206 108" strokeWidth="2.8" />
      <path d="M62 105L80 91L92 98L112 78L121 73L129 76L140 69L151 81L157 84L168 96L180 99L192 106" strokeWidth="1.8" />
      <path d="M97 101L113 87H139L154 96H121L111 103M109 83H144M126 75L131 82M132 88L138 95" strokeWidth="1.55" />
      <path d="M36 103Q50 94 66 104M167 105Q186 96 203 107" strokeWidth="3.1" />
      <path d="M48 89Q57 84 67 88M173 83Q181 79 194 88" strokeWidth="1.5" />

      <g strokeWidth="2.25">
        <path d="M20 115H220M20 132H220M24 137H216" strokeWidth="3.2" />
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} d={`M${25 + i * 19} 131l9.5 -16 9.5 16`} />
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <path key={i} d={`M${25 + i * 19} 115v17`} strokeWidth="1.4" />
        ))}
        <path d="M31 136L36 147V157M204 136L200 147V157M75 136V156H84V136M156 136V156H165V136" strokeWidth="3" />
        <path d="M39 150Q56 132 74 149M85 152Q120 129 155 152M166 149Q184 132 201 150" strokeWidth="2.8" />
        <path d="M44 153Q56 142 70 153M91 154Q120 137 149 154M171 153Q184 142 196 153" strokeWidth="1.5" />
      </g>

      <path d="M46 158Q69 155 91 159T134 159T180 158M54 164Q75 160 99 164T146 164T184 163M78 170Q103 167 129 170T164 170" strokeWidth="1.8" />
      <path d="M31 140L43 146M198 156L208 149M48 151L54 153" strokeWidth="1.5" />

      <Flower x={54} y={78} scale={0.8} />
      <Flower x={184} y={78} scale={0.77} />
      <Flower x={35} y={104} scale={0.57} />
      <path d="M75 73Q68 65 77 63Q84 68 75 73ZM196 98Q195 89 203 92Q206 99 196 98ZM143 62Q149 56 155 61Q150 67 143 62Z" strokeWidth="1.4" />

      <Inscription y={187} size={15} width={118}>秩父・旧秩父橋</Inscription>
      <path d="M57 178H69M171 178H183" strokeWidth="2.4" />
      <circle cx="120" cy="194" r="1.8" fill={INK} stroke="none" />
    </>
  );
}

function UjiByodoin() {
  return (
    <>
      <path d="M62 11H178L229 62V178L178 229H62L11 178V62Z" strokeWidth="5" />
      <path d="M65 19H175L221 65V175L175 221H65L19 175V65Z" strokeWidth="1.7" />
      <path d="M27 73V60L66 25H78M162 25H174L213 60V74M27 166V176L65 214H77M163 214H175L213 176V166" strokeWidth="2.1" />
      <Inscription y={45} size={19} width={59}>宇 治</Inscription>
      <path d="M64 37H83M157 37H176" strokeWidth="2.2" />

      <g transform="translate(171 62) rotate(-13)">
        <path
          d="M-25 3Q-12 3 -5 -5Q-3 -19 7 -24Q5 -12 12 -8Q21 -10 26 -5L35 -3L25 0Q20 6 11 5Q-3 17 -20 13L-9 6L-25 8Z"
          fill="#356c72"
          stroke="none"
        />
        <path d="M-17 5L-29 13M-15 9L-24 19" stroke="#356c72" strokeWidth="2" />
      </g>

      <path d="M30 97Q43 86 60 94Q67 84 80 90M159 94Q178 85 190 94Q199 89 211 95" strokeWidth="1.8" />
      <path d="M34 103H69M173 102H205" strokeWidth="1.3" />

      <g strokeWidth="2.3">
        <path d="M86 84Q101 84 120 67Q139 84 154 84L164 80Q159 92 146 93H94Q81 92 76 80Z" fill={INK} stroke="none" />
        <path d="M84 83Q101 81 120 64Q139 81 156 83M120 64V56M111 64L120 58L129 64" />
        <path d="M101 73Q90 68 95 60Q96 66 103 64L106 70M139 73Q150 68 145 60Q144 66 137 64L134 70" strokeWidth="1.8" />
        <path d="M94 94V108M103 94V106M137 94V106M146 94V108M110 94V104H130V94" />
        <path d="M79 111Q101 108 120 96Q139 108 161 111L171 106Q165 119 151 120H89Q75 119 69 106Z" fill={INK} stroke="none" />
        <path d="M74 108Q101 104 120 94Q139 104 166 108" strokeWidth="1.7" />
        <path d="M87 121V151M96 121V151M144 121V151M153 121V151M105 121V151H135V121M120 123V151" strokeWidth="3" />
        <path d="M110 124H130M110 130H130M110 136H130M110 142H130M113 123V147M127 123V147" strokeWidth="1.1" />
        <path d="M79 150H161V155H79ZM91 156H149V160H91Z" />
      </g>

      {[-1, 1].map((side) => (
        <g key={side} transform={side < 0 ? 'translate(240 0) scale(-1 1)' : undefined}>
          <path d="M153 116Q176 117 192 103Q199 111 212 111L216 108Q212 121 202 121H155Z" fill={INK} stroke="none" />
          <path d="M160 122V149M172 122V149M185 121V149M199 122V149M207 122V149M156 146H211M155 151H210" strokeWidth="2.5" />
          <path d="M162 128H206M162 138H206" strokeWidth="1.4" />
          <path d="M176 119V111L191 99L205 108M191 98V92" strokeWidth="1.8" />
        </g>
      ))}

      <path d="M28 159Q52 153 76 160M165 159Q189 153 212 160M31 168Q52 161 77 168T121 168T165 168T209 168M40 177Q60 170 84 177T129 177T174 177T202 177M53 186Q72 180 95 186T141 186T187 186" strokeWidth="2.2" />
      <path d="M65 192H175M79 196H161" strokeWidth="1.4" />
      <Inscription y={212} size={13} width={101} latin>BYODO-IN</Inscription>
      <Spark x={57} y={56} r={4.5} />
      <Spark x={72} y={64} r={3.2} />
    </>
  );
}

function GifuSweets() {
  return (
    <>
      <rect x="11" y="11" width="218" height="218" rx="29" strokeWidth="5" />
      <rect x="19" y="19" width="202" height="202" rx="22" strokeWidth="1.7" />
      <path d="M28 54V40Q28 28 40 28H58M182 28H200Q212 28 212 40V54M28 185V201Q28 212 40 212H55M185 212H200Q212 212 212 200V185" strokeWidth="2.2" />
      <Inscription y={46} size={16} width={141}>岐阜・川原町</Inscription>
      <path d="M55 52H185M70 56H170" strokeWidth="1.6" />

      <g strokeWidth="2.1">
        <path d="M26 85L43 67H92L108 85ZM97 85L112 62H140L157 85Z" />
        <path d="M32 80H103M103 79H151M38 74H97M109 71H145" strokeWidth="1.3" />
        <path d="M22 85H160V91H22Z" fill={INK} stroke="none" />
        <path d="M31 92V144M93 92V144M104 92V142M145 92V133M28 116H148M28 120H148M27 145H137" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M${36 + i * 4.5} 95V113`} strokeWidth="1.4" />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M${109 + i * 5} 94V113`} strokeWidth="1.25" />
        ))}
        <path d="M35 124H59V144H35ZM64 124H88V144H64ZM109 124H132V144H109Z" />
        <path d="M41 124V144M47 124V144M53 124V144M70 124V144M76 124V144M82 124V144M115 124V144M121 124V144M127 124V144" strokeWidth="1.3" />
        <path d="M27 106H96L103 114H22ZM102 106H151L156 114H97Z" fill={INK} stroke="none" />
        <path d="M110 63V57M139 63V57M44 67V62M89 67V62" />
      </g>

      <g transform="translate(25 149)" strokeWidth="2">
        <path d="M0 9Q0 3 7 3H89Q99 3 102 12V31H0Z" />
        <path d="M0 11H102M0 23H102M0 27H102" />
        <path d="M6 3H91L95 8H2ZM0 27H102V31H0Z" fill={INK} stroke="none" />
        {[7, 20, 33, 46, 59].map((x) => (
          <rect key={x} x={x} y="13" width="9" height="7" rx="1" fill={INK} stroke="none" />
        ))}
        <path d="M72 12V29H82V12ZM86 12H99V21H86Z" strokeWidth="1.5" />
        <circle cx="93" cy="25" r="1.8" fill={INK} />
        <path d="M15 3V0H34V3M54 3V0H74V3" />
        <circle cx="17" cy="34" r="4" fill={INK} />
        <circle cx="80" cy="34" r="4" fill={INK} />
        <path d="M0 39H106M5 43H104" strokeWidth="1.6" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M${8 + i * 13} 39l4 4`} strokeWidth="1.1" />
        ))}
      </g>

      <g strokeWidth="2.4">
        <path d="M149 97Q149 80 163 74Q171 70 176 62Q192 74 192 87Q194 102 175 104Q158 105 149 97Z" />
        <path d="M151 93Q171 87 191 93Q189 102 174 104Q160 104 151 93Z" fill={INK} stroke="none" />
        <path d="M162 87Q161 77 174 72M170 84Q171 78 177 75M182 81L185 87" strokeWidth="1.5" />
        <path d="M174 64Q184 54 197 62Q188 71 174 64Z" />
        <path d="M170 103Q162 108 164 115Q151 118 153 128Q140 132 144 143Q132 150 138 161Q129 168 137 176H209Q217 168 210 160Q215 150 204 143Q208 132 196 127Q199 117 186 114Q185 105 176 103Z" />
        {Array.from({ length: 7 }, (_, i) => {
          const y = 115 + i * 8.5;
          const left = 164 - i * 4.3;
          const right = 185 + i * 4;
          return (
            <path key={i} d={`M${left} ${y}Q${(left + right) / 2} ${y - 7} ${right} ${y}Q${right + 4} ${y + 5} ${right - 5} ${y + 6}L${left + 3} ${y + 6}`} strokeWidth="1.7" />
          );
        })}
        <path d="M137 177H211L205 186H143ZM130 188Q173 200 216 188ZM147 180H201" />
        <path d="M173 107V113M168 109L165 112M178 109L181 112" strokeWidth="1.4" />
      </g>

      <Inscription y={211} size={12.5} width={117} latin>TARUMI RAILWAY</Inscription>
    </>
  );
}

function DogoOnsen() {
  return (
    <>
      <path d="M120 9Q169 29 217 24L214 116Q211 181 120 231Q29 181 26 116L23 24Q71 29 120 9Z" strokeWidth="5" />
      <path d="M120 18Q164 35 209 32L206 115Q201 173 120 221Q39 173 34 115L31 32Q76 35 120 18Z" strokeWidth="1.7" />

      <g strokeWidth="2">
        <path d="M58 67Q68 64 76 55Q67 45 46 47Q54 55 61 58Q48 54 40 60Q51 63 58 67Z" fill={INK} stroke="none" />
        <path d="M73 56Q80 50 84 55Q89 61 81 64Q74 66 77 71L87 75M83 55L98 54L85 59" />
        <path d="M63 65L59 75M69 62L66 75" strokeWidth="1.4" />
        <path d="M149 50Q157 43 151 36Q145 30 151 25M164 59Q175 49 168 40Q164 35 169 30M179 71Q191 61 183 50Q177 43 184 38" strokeWidth="2.5" />
        <path d="M52 101Q44 94 49 86Q54 81 49 78M190 109Q199 100 194 91Q189 85 194 80" strokeWidth="1.9" />
      </g>

      <g strokeWidth="2.4">
        <path d="M120 33V47M116 36H124M113 43H127" />
        <path d="M96 61Q110 57 120 45Q130 57 144 61L150 58Q146 68 138 68H102Q94 68 90 58Z" fill={INK} stroke="none" />
        <path d="M102 68V86M110 68V83M130 68V83M138 68V86" />
        <path d="M114 70H126V82H114ZM120 70V82M114 76H126" strokeWidth="1.5" />
        <path d="M79 93Q101 90 120 76Q139 90 161 93L170 89Q165 100 154 101H86Q75 100 70 89Z" fill={INK} stroke="none" />
        <path d="M85 101V118M96 101V115M144 101V115M155 101V118M103 103H137V112H103Z" />
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d={`M${107 + i * 5} 103v9`} strokeWidth="1.2" />
        ))}
        <path d="M48 123Q74 123 94 107Q120 115 146 107Q166 123 192 123L198 119Q194 131 181 132H59Q46 131 42 119Z" fill={INK} stroke="none" />
        <path d="M56 134V152H184V134M67 134V150M80 134V150M160 134V150M173 134V150M91 151V131Q120 108 149 131V151" />
        <path d="M100 150V134Q120 117 140 134V150M110 149V135H130V149M120 136V149" strokeWidth="1.9" />
        <path d="M62 154H178M70 159H170" strokeWidth="2" />
        <path d="M99 134Q120 116 141 134M106 128L103 124M120 123V118M134 128L137 124" strokeWidth="1.5" />
      </g>

      <g strokeWidth="1.9">
        <path d="M54 164Q42 153 44 145Q57 146 66 158Q54 149 54 164Z" fill={INK} stroke="none" />
        <path d="M61 165Q53 166 53 174Q53 184 64 184Q76 184 76 173Q75 164 67 165Z" />
        <path d="M64 167L65 159Q77 151 83 158Q75 165 65 161" />
        <path d="M186 164Q198 153 196 145Q183 146 174 158Q186 149 186 164Z" fill={INK} stroke="none" />
        <path d="M179 165Q187 166 187 174Q187 184 176 184Q164 184 164 173Q165 164 173 165Z" />
        <path d="M176 167L175 159Q163 151 157 158Q165 165 175 161" />
      </g>

      <Inscription y={178} size={16} width={78}>道後温泉</Inscription>
      <path d="M93 189Q120 183 147 189M99 194Q120 200 141 194M108 200Q120 205 132 200" strokeWidth="1.8" />
      <path d="M113 190Q108 186 113 182M120 191Q125 186 120 182M128 190Q123 186 128 182" strokeWidth="1.4" />
      <Spark x={120} y={212} r={3.6} />
    </>
  );
}

function NagasakiTram() {
  return (
    <>
      <path d="M21 219V113Q21 54 120 10Q219 54 219 113V219Z" strokeWidth="5" />
      <path d="M29 211V113Q29 60 120 19Q211 60 211 113V211Z" strokeWidth="1.8" />
      <path d="M34 197H206M37 201H203" strokeWidth="1.5" />

      <g strokeWidth="1.6">
        {[0, 1].map((side) => (
          <g key={side} transform={side ? 'translate(240 0) scale(-1 1)' : undefined}>
            <path d="M37 142V110Q37 86 61 66Q77 83 77 109V142Z" strokeWidth="2.4" />
            <path d="M60 70V142M38 103H76M37 125H77" />
            <path d="M42 91L75 126M38 106L70 140M39 125L54 141M52 78L76 104M68 85L37 118M75 99L38 139M75 121L56 141" />
            <path d="M50 100L60 89L70 100L60 111ZM50 123L60 112L70 123L60 134Z" strokeWidth="2.1" />
            <path d="M56 100L60 95L64 100L60 105ZM56 123L60 118L64 123L60 128Z" fill={INK} stroke="none" />
          </g>
        ))}
      </g>

      <g strokeWidth="2.3">
        <path d="M120 30V45M115 35H125M105 92L120 44L135 92Z" />
        <path d="M114 79L120 56L126 79Z" fill={INK} stroke="none" />
        <path d="M86 106L95 73L104 106M136 106L145 73L154 106M95 65V77M91 69H99M145 65V77M141 69H149" />
        <path d="M82 143V107L104 95L120 81L136 95L158 107V143" />
        <path d="M87 110L104 101L120 88L136 101L153 110M99 106V140M141 106V140" />
        <circle cx="120" cy="106" r="12" />
        <circle cx="120" cy="106" r="4.5" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M120 101V95" transform={`rotate(${i * 45} 120 106)`} strokeWidth="1.5" />
        ))}
        <path d="M108 141V132Q108 123 120 119Q132 123 132 132V141M114 141V131Q120 122 126 131V141M120 127V141" />
        <path d="M88 117Q92 110 96 117V131H88ZM144 117Q148 110 152 117V131H144Z" fill={INK} stroke="none" />
      </g>

      <g strokeWidth="2">
        <path d="M42 154Q42 144 54 144H146L170 138L195 144L198 176L176 187H47Q42 187 42 181Z" />
        <path d="M43 153H145V184M145 146L170 141L194 147M170 141V183M146 183L171 187L198 176M43 173H145M43 178H145" />
        <path d="M44 149H145L160 145H50ZM43 178H145V184H43Z" fill={INK} stroke="none" />
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={49 + i * 15} y="155" width="11" height="14" rx="1.4" strokeWidth="1.7" />
        ))}
        <path d="M149 152L166 148V165L149 168ZM174 148L191 152L192 165L174 166Z" />
        <path d="M149 172L168 170M174 170L194 168" strokeWidth="2.4" />
        <circle cx="159" cy="176" r="3" fill={INK} />
        <circle cx="184" cy="175" r="3" fill={INK} />
        <path d="M80 144L96 133L114 144M96 133L112 124H132M73 141H118" />
        <circle cx="65" cy="189" r="4" fill={INK} />
        <circle cx="128" cy="189" r="4" fill={INK} />
        <path d="M37 193H149L205 182M47 190H146" strokeWidth="1.5" />
      </g>

      <Inscription y={214} size={13} width={101}>長崎・大浦</Inscription>
      <Spark x={85} y={60} r={3.5} />
      <Spark x={155} y={60} r={3.5} />
    </>
  );
}

function AomoriFerry({ uid }: ArtworkProps) {
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 45} 120 120)`} strokeWidth="2.4">
          <path d="M114 29V20Q109 17 112 11Q120 4 128 11Q131 17 126 20V29Z" />
          <path d="M114 22H126M115 26H125" strokeWidth="1.5" />
          <path d="M117 12Q120 9 123 12" />
        </g>
      ))}

      <circle cx="120" cy="120" r="96" strokeWidth="5" />
      <circle cx="120" cy="120" r="88.5" strokeWidth="2.2" />
      <circle cx="120" cy="120" r="92" strokeWidth="1.4" strokeDasharray="1 8" />
      <ArcInscription id={`${uid}-aomori`} d="M43 120A77 77 0 0 1 197 120" size={10.6} spacing={1.2}>
        AOMORI · HAKODATE
      </ArcInscription>

      <g strokeWidth="2.3">
        <path d="M72 71Q58 63 53 79Q49 94 62 109Q69 116 77 111Q85 116 93 107Q105 93 100 79Q95 65 81 71L76 74Z" />
        <path d="M76 74Q78 62 72 57M76 69Q84 54 97 61Q91 71 76 69Z" />
        <path d="M62 81Q57 90 64 98M68 104L72 106" strokeWidth="1.6" />
        <path d="M104 75Q112 70 120 75Q128 68 137 72M138 65Q145 60 152 65Q158 58 165 62" strokeWidth="1.8" />
      </g>

      <g strokeWidth="2.1">
        <path d="M103 91H119V106H103ZM132 89H145V106H132Z" />
        <path d="M101 88H121V93H101ZM130 86H147V91H130Z" fill={INK} stroke="none" />
        <path d="M110 85Q102 80 112 78Q120 76 117 72M139 83Q132 78 143 75Q150 73 146 69" strokeWidth="1.6" />
        <path d="M153 104V75M150 77H173L166 82L173 87H153M144 97H166" />
        <path d="M88 125V109H107V102H171L181 112V125M101 109H173L181 115M89 117H182" />
        <path d="M97 106H170" strokeWidth="2.5" />
        <path d="M56 126H184L202 118Q199 141 178 151H66Q51 143 39 124Z" />
        <path d="M44 129H187L198 125L194 136H51Z" fill={INK} stroke="none" />
        <path d="M55 139H188M70 146H177" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={94 + i * 9.2} y="110" width="5" height="4.8" fill={INK} stroke="none" />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={69 + i * 9.1} y="119" width="5.2" height="4.4" fill={INK} stroke="none" />
        ))}
        <path d="M61 125V113M57 113H65M183 125V107M179 108H188" strokeWidth="1.6" />
      </g>

      <path d="M39 149Q48 139 59 149T79 149T99 149T119 149T139 149T159 149T179 149T199 149" strokeWidth="3" />
      <path d="M42 157Q52 148 62 157T82 157T102 157T122 157T142 157T162 157T182 157T198 157" strokeWidth="2.4" />
      <path d="M50 165Q60 157 70 165T90 165T110 165T130 165T150 165T170 165T190 165" strokeWidth="1.9" />
      <path d="M62 172H92M101 173H134M145 172H178" strokeWidth="1.5" />
      <Inscription y={190} size={15} width={83}>青函航路</Inscription>
      <Spark x={67} y={181} r={3.2} />
      <Spark x={173} y={181} r={3.2} />
    </>
  );
}

function SapporoNoria({ uid }: ArtworkProps) {
  const outline = Array.from({ length: 64 }, (_, i) => {
    const a = i * Math.PI / 32 - Math.PI / 2;
    const r = i % 2 === 0 ? 115 : 105;
    return `${i === 0 ? 'M' : 'L'}${120 + Math.cos(a) * r} ${120 + Math.sin(a) * r}`;
  }).join('');

  return (
    <>
      <path d={`${outline}Z`} strokeWidth="3.1" />
      <circle cx="120" cy="120" r="100" strokeWidth="3.4" />
      <circle cx="120" cy="120" r="95.5" strokeWidth="1.4" strokeDasharray="2 4" />

      <ArcInscription id={`${uid}-sapporo`} d="M39 121A81 81 0 0 1 201 121" size={12.6} spacing={1.8}>
        SAPPORO · NORIA
      </ArcInscription>

      <g strokeWidth="2.1">
        <path d="M66 178L99 114L132 178M77 178L99 128L121 178M72 165H126" />
        <circle cx="99" cy="116" r="54" strokeWidth="2.8" />
        <circle cx="99" cy="116" r="48" strokeWidth="1.7" />
        {Array.from({ length: 16 }, (_, i) => {
          const a = i * Math.PI / 8;
          const x = 99 + 54 * Math.sin(a);
          const y = 116 - 54 * Math.cos(a);
          const b = a + Math.PI / 16;
          return (
            <g key={i}>
              <path d={`M99 116L${x} ${y}L${99 + Math.sin(b) * 48} ${116 - Math.cos(b) * 48}`} strokeWidth="1.6" />
              <g transform={`translate(${x} ${y})`}>
                <path d="M0 -1V3M-4 4Q0 1 4 4V9Q0 12 -4 9Z" fill={i === 6 ? '#b8475a' : 'none'} stroke={i === 6 ? '#b8475a' : INK} strokeWidth="1.6" />
                <path d="M-3 6H3" strokeWidth="1" />
              </g>
            </g>
          );
        })}
        <circle cx="99" cy="116" r="10" fill={INK} stroke="none" />
        <circle cx="99" cy="116" r="15" />
        <path d="M53 180H145M60 185H139" strokeWidth="2.5" />
      </g>

      <Snowflake x={167} y={67} size={14} />
      <Snowflake x={188} y={91} size={9} />
      <Snowflake x={45} y={155} size={10} />
      <Snowflake x={142} y={52} size={6.5} />

      <g strokeWidth="2.25">
        <path d="M153 127H199L190 151Q185 160 179 161V174L193 180H159L173 174V161Q166 159 162 151Z" />
        <path d="M158 133Q168 139 179 132T195 133M162 143Q174 149 191 141M167 152H186" />
        <path d="M156 126Q149 118 158 112Q155 103 166 102Q171 95 178 103Q187 97 191 107Q202 110 197 120L195 126Z" />
        <path d="M163 115Q170 106 180 115Q189 108 194 117M165 122Q174 116 184 122" strokeWidth="1.6" />
        <circle cx="176" cy="101" r="5" fill={INK} />
        <path d="M176 96Q177 86 185 84M187 111L202 87M192 113L207 90M201 87Q206 84 207 90" />
        <path d="M162 136L166 143M171 139L176 147M185 137L181 145" strokeWidth="1.5" />
      </g>

      <Spark x={79} y={53} r={4} />
      <Spark x={200} y={111} r={4} />
      <Spark x={151} y={174} r={3.2} />
      <Inscription y={202} size={15.5} width={98}>札幌・薄野</Inscription>
      <path d="M92 208Q120 214 148 208" strokeWidth="1.7" />
    </>
  );
}

function OtaruCanal() {
  return (
    <>
      <path d="M13 191V93Q13 42 66 35L120 13L174 35Q227 42 227 93V191Q120 259 13 191Z" strokeWidth="5" />
      <path d="M21 187V93Q21 50 69 42L120 21L171 42Q219 50 219 93V187Q120 247 21 187Z" strokeWidth="1.8" />
      <path d="M32 81Q36 54 70 48L120 29L170 48Q204 54 208 81" strokeWidth="1.4" strokeDasharray="3 4" />
      <Inscription y={58} size={17} width={95}>小樽運河</Inscription>
      <path d="M79 64H161" strokeWidth="1.7" />

      <g strokeWidth="2.5">
        <path d="M43 166H62L59 161H46ZM49 161V113H56V161M45 116H60M44 110H61V114H44Z" />
        <path d="M39 84H66L61 109H44ZM36 84L43 76H62L69 84ZM48 76L52 70L57 76" />
        <path d="M52 69V63M47 67H57M52 85V109M43 88L48 106M62 88L57 106M46 102H59" strokeWidth="1.5" />
        <path d="M42 91L33 87M65 92L73 89M40 99L31 101M64 100L73 103" strokeWidth="1.7" />
        <path d="M47 123Q38 120 37 128Q38 133 43 130M58 123Q67 120 68 128Q67 133 62 130" strokeWidth="2" />
      </g>

      <g strokeWidth="2.2">
        <path d="M76 141V105L102 83L127 100V141ZM127 141V100L150 85L174 101V141ZM174 141V101L192 91L210 105V141Z" />
        <path d="M72 106L102 80L128 97L150 82L174 98L192 88L214 104M76 110H210M77 134H209" />
        <path d="M88 113H113V137H88ZM135 113H159V137H135ZM179 114H200V137H179Z" />
        <path d="M100 114V136M147 114V136M189 115V136M89 121H112M135 121H159M179 122H200" strokeWidth="1.5" />
        <path d="M94 98H109V104H94ZM144 96H156V103H144ZM187 101H197V106H187Z" fill={INK} stroke="none" />
        <path d="M78 115H87M114 116H126M78 123H87M114 125H126M161 116H173M161 125H173M201 119H209M201 129H209" strokeWidth="1.3" />
        <path d="M69 142H214M73 146H207" strokeWidth="2.8" />
      </g>

      <g strokeWidth="1.8">
        <path d="M73 151Q99 148 122 152T170 152T210 150M64 158Q93 154 116 158T158 158T205 156M68 165Q93 160 114 165T162 165T199 163M82 170Q108 167 122 170T176 170" />
        <path d="M91 149L96 154M108 150L104 157M137 149L145 157M154 150L150 162M183 148L189 155M198 149L193 160M48 171H61M43 175H57" strokeWidth="2" />
      </g>

      <g transform="translate(177 67)" strokeWidth="1.75">
        <path d="M-17 2L-4 -2L-8 -13L6 -6Q14 -11 19 -5L26 -2L18 2Q15 12 4 12L-6 7L-19 11L-12 5Z" />
        <path d="M-4 -2L4 12L6 -6L-12 5L15 5M-8 -13L6 4" strokeWidth="1.15" />
        <circle cx="14" cy="-3" r="1.4" fill={INK} stroke="none" />
      </g>

      <path d="M27 183Q120 158 213 183M30 190Q120 168 210 190" strokeWidth="2.6" />
      {Array.from({ length: 13 }, (_, i) => {
        const x = 33 + i * 14.5;
        const y = 171.5 + (x - 120) * (x - 120) * 0.00145;
        return <path key={i} d={`M${x} ${y}l${(x - 120) * 0.017} 7`} strokeWidth="1.35" />;
      })}

      <Inscription y={201} size={13} width={120} latin>OTARU CANAL</Inscription>
      <path d="M97 209Q120 216 143 209" strokeWidth="1.6" />
      <Spark x={113} y={72} r={4} />
    </>
  );
}

const SOYA_BELLS = [
  [94, 70, -20],
  [81, 79, -16],
  [69, 91, -12],
  [60, 105, -7],
  [54, 120, 1],
  [53, 135, 9],
  [58, 150, 17],
] as const;

function SuzuranSoya({ uid }: ArtworkProps) {
  return (
    <>
      <circle cx="120" cy="120" r="112" strokeWidth="5.5" />
      <circle cx="120" cy="120" r="104" strokeWidth="2.8" />
      <circle cx="120" cy="120" r="98.5" strokeWidth="1.25" strokeDasharray="1 5.2" />
      <path d="M28 120A92 92 0 0 1 212 120" strokeWidth="1.2" opacity=".65" />
      <ArcInscription
        id={`${uid}-soya`}
        d="M38 124A82 82 0 0 1 202 124"
        japanese
        size={15}
        spacing={2}
      >
        余白に咲くスズラン
      </ArcInscription>

      <g strokeWidth="2">
        <path d="M90 144Q120 139 156 143T203 141M95 149Q118 146 151 150T201 149M103 154Q134 152 163 155T198 154" strokeWidth="1.5" />
        <path d="M87 162Q119 151 154 159T199 162M84 168Q125 161 158 167T190 169" strokeWidth="2.4" />
        <path d="M104 178Q114 171 126 176M132 177Q149 171 165 176M94 175L90 169M98 175L99 169M179 176L184 169M174 175L174 170" strokeWidth="1.5" />
      </g>

      <g strokeWidth="2.4">
        <path
          d="M101 143L142 68L176 143ZM116 136H161L141 88Z"
          fill={INK}
          fillRule="evenodd"
          stroke="none"
        />
        <path d="M101 143L142 68L176 143ZM110 139L141 82L167 139Z" />
        <path d="M97 143H180V149H97ZM103 150H174V154H103Z" />
        <path d="M141 89V135M119 135H161" strokeWidth="1.35" />
        <path d="M141 102L144 109L152 110L146 115L148 123L141 119L134 123L136 115L130 110L138 109Z" fill={INK} stroke="none" />
        <path d="M143 68L148 71L181 142L176 143" strokeWidth="1.7" />
      </g>

      <g strokeWidth="1.9">
        <path d="M104 171Q98 128 101 91Q104 65 94 62Q81 57 68 78Q45 111 55 151" />
        <path d="M105 179Q78 168 77 119Q96 132 105 179ZM106 179Q102 139 119 114Q122 148 106 179Z" />
        <path d="M102 171Q87 151 82 132M108 169Q114 139 116 129" strokeWidth="1.2" />
        {SOYA_BELLS.map(([x, y, rotation], i) => (
          <g key={i} data-suzuran={i + 1} transform={`translate(${x} ${y}) rotate(${rotation})`}>
            <path d="M-3 -7Q4 -9 5 -2M5 -2Q-1 -2 0 4L-3 9Q0 12 2 10Q5 14 8 10Q11 12 14 9L11 4Q11 -2 5 -2Z" />
            <path d="M3 1Q1 5 2 8M7 1Q10 5 9 8" strokeWidth="1" />
            <path d="M4 12V14M7 12V14" strokeWidth="1.1" />
          </g>
        ))}
      </g>

      <g transform="translate(174 76) rotate(-14)">
        <path d="M-23 -9Q-10 -11 -1 -4Q5 -14 16 -16L10 -6Q19 -3 26 -5L21 0Q10 5 3 3L-10 13L-6 3L-20 8L-11 0Z" fill={INK} stroke="none" />
      </g>
      <path d="M109 67Q114 60 119 67Q124 60 129 64" strokeWidth="1.7" />
      <Spark x={113} y={80} r={3.5} />
      <Spark x={193} y={101} r={4.2} />

      <Inscription y={191} size={12.5} width={111} latin>45°31′ N · SOYA</Inscription>
      <Inscription y={208} size={14} width={67}>宗 谷 岬</Inscription>
      <path d="M67 198L79 202M161 202L173 198" strokeWidth="1.8" />
    </>
  );
}

const ARTWORKS: Record<StampDesignId, React.ComponentType<ArtworkProps>> = {
  'tokyo-shimokita': TokyoShimokita,
  'chichibu-bridge': ChichibuBridge,
  'uji-byodoin': UjiByodoin,
  'gifu-sweets': GifuSweets,
  'dogo-onsen': DogoOnsen,
  'nagasaki-tram': NagasakiTram,
  'aomori-ferry': AomoriFerry,
  'sapporo-noria': SapporoNoria,
  'otaru-canal': OtaruCanal,
  'suzuran-soya': SuzuranSoya,
};

export function StationStampSvg({
  designId,
  size = 180,
  faded = false,
  showTexture = true,
  className,
}: StationStampSvgProps) {
  const uid = `eki-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const meta = STAMP_DESIGN_CATALOG[designId];
  const Artwork = ARTWORKS[designId];
  const seed = 13 + STAMP_DESIGN_LIST.findIndex((item) => item.id === designId) * 17;
  const graphic = React.useMemo(() => <Artwork uid={uid} />, [Artwork, uid]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 240"
      width={size}
      height={size}
      role="img"
      aria-label={`${meta.nameJa}${faded ? '，未盖印' : ''}`}
      className={className}
      data-stamp-design={designId}
      color={meta.inkColor}
      style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
    >
      <title>{meta.nameJa}</title>
      <desc>{meta.motifDescription}</desc>

      {showTexture && (
        <defs>
          <filter
            id={`${uid}-ink`}
            x="-6%"
            y="-6%"
            width="112%"
            height="112%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.53"
              numOctaves="3"
              seed={seed}
              stitchTiles="stitch"
              result="grain"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="grain"
              scale="1.35"
              xChannelSelector="R"
              yChannelSelector="G"
              result="rough"
            />
            <feColorMatrix
              in="grain"
              type="matrix"
              values="0 0 0 0 0
                      0 0 0 0 0
                      0 0 0 0 0
                      1.3 1.3 1.3 0 -0.84"
              result="inkDensity"
            />
            <feComposite in="rough" in2="inkDensity" operator="in" />
          </filter>
        </defs>
      )}

      <g
        fill="none"
        stroke={INK}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={faded ? 0.21 : 0.97}
        filter={showTexture ? `url(#${uid}-ink)` : undefined}
      >
        {graphic}
      </g>
    </svg>
  );
}
