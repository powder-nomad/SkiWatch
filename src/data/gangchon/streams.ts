import { Stream, StreamType } from "../Util";

// Mirrors open-ski-data registry/kr/gangwon/elysian-gangchon/webcams.json, which
// replaces this list once it loads. Used only if the registry fails to load.
export const streams: Stream[] = [
  {
    name: {
      ko: "챌린지하우스 광장",
      en: "Challenge House Plaza",
      ja: "チャレンジ ハウス 広場",
    },
    type: StreamType.HLS,
    url: "https://webcam01.elysian.co.kr/main.stream/playlist.m3u8?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiL21haW4uc3RyZWFtIiwiZXhwIjoxODI0ODcyNDAwfQ.ZQxQ30C3ZxdlaA88LHJTN1dhdMhxxjPUAEI1ymZnB1g",
  },
  {
    name: {
      ko: "페가수스 슬로프",
      en: "Pegasus",
      ja: "ペガサス",
    },
    type: StreamType.HLS,
    url: "https://webcam02.elysian.co.kr/main.stream/playlist.m3u8?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiL21haW4uc3RyZWFtIiwiZXhwIjoxODI0ODcyNDAwfQ.ZQxQ30C3ZxdlaA88LHJTN1dhdMhxxjPUAEI1ymZnB1g",
  },
  {
    name: {
      ko: "디어 슬로프",
      en: "Deer",
      ja: "ディア",
    },
    type: StreamType.HLS,
    url: "https://webcam03.elysian.co.kr/main.stream/playlist.m3u8?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiL21haW4uc3RyZWFtIiwiZXhwIjoxODI0ODcyNDAwfQ.ZQxQ30C3ZxdlaA88LHJTN1dhdMhxxjPUAEI1ymZnB1g",
  },
  {
    name: {
      ko: "래빗 슬로프",
      en: "Rabbit",
      ja: "ラビット",
    },
    type: StreamType.HLS,
    url: "https://webcam04.elysian.co.kr/main.stream/playlist.m3u8?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiL21haW4uc3RyZWFtIiwiZXhwIjoxODI0ODcyNDAwfQ.ZQxQ30C3ZxdlaA88LHJTN1dhdMhxxjPUAEI1ymZnB1g",
  },
  {
    name: {
      ko: "드래곤 슬로프",
      en: "Dragon",
      ja: "ドラゴン",
    },
    type: StreamType.HLS,
    url: "https://webcam05.elysian.co.kr/main.stream/playlist.m3u8?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiL21haW4uc3RyZWFtIiwiZXhwIjoxODI0ODcyNDAwfQ.ZQxQ30C3ZxdlaA88LHJTN1dhdMhxxjPUAEI1ymZnB1g",
  },
  {
    name: {
      ko: "알프하우스 광장",
      en: "Alp House",
      ja: "アルプハウス",
    },
    type: StreamType.HLS,
    url: "https://webcam06.elysian.co.kr/main.stream/playlist.m3u8?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiL21haW4uc3RyZWFtIiwiZXhwIjoxODI0ODcyNDAwfQ.ZQxQ30C3ZxdlaA88LHJTN1dhdMhxxjPUAEI1ymZnB1g",
  },
];
