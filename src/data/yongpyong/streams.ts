import { Stream, StreamType } from "../Util";

// Mirrors open-ski-data registry/kr/gangwon/yongpyong/webcams.json, which replaces
// this list once it loads; this copy is what a deep link plays first.
// Yongpyong moved from Ycam1/camNN.stream/playlist.m3u8 to camNN/index.m3u8 (2026-12).
export const streams: Stream[] = [
  {
    name: {
      ko: "옐로우",
      en: "Yellow",
      ja: "イエロー",
    },
    type: StreamType.HLS,
    url: "https://live.yongpyong.co.kr/cam11/index.m3u8",
  },
  {
    name: {
      ko: "핑크",
      en: "Pink",
      ja: "ピンク",
    },
    type: StreamType.HLS,
    url: "https://live.yongpyong.co.kr/cam10/index.m3u8",
  },
  {
    name: {
      ko: "베이스 전경 / 레드 슬로프",
      en: "Base Overview / Red Slope",
      ja: "ベース 全景 / レッド スロープ",
    },
    type: StreamType.HLS,
    url: "https://live.yongpyong.co.kr/cam08/index.m3u8",
  },
  {
    name: {
      ko: "메가그린",
      en: "Mega Green",
      ja: "メガグリーン",
    },
    type: StreamType.HLS,
    url: "https://live.yongpyong.co.kr/cam04/index.m3u8",
  },
  {
    name: {
      ko: "골드 베이스",
      en: "Gold Base",
      ja: "ゴールド ベース",
    },
    type: StreamType.HLS,
    url: "https://live.yongpyong.co.kr/cam09/index.m3u8",
  },
  {
    name: {
      ko: "골드 정상",
      en: "Gold Peak",
      ja: "ゴールド 山頂",
    },
    type: StreamType.HLS,
    url: "https://live.yongpyong.co.kr/cam03/index.m3u8",
  },
  {
    name: {
      ko: "레인보우 베이스",
      en: "Rainbow Base",
      ja: "レインボー ベース",
    },
    type: StreamType.HLS,
    url: "https://live.yongpyong.co.kr/cam07/index.m3u8",
  },
  {
    name: {
      ko: "레인보우 정상",
      en: "Rainbow Peak",
      ja: "レインボー 山頂",
    },
    type: StreamType.HLS,
    url: "https://live.yongpyong.co.kr/cam01/index.m3u8",
  },
  {
    name: {
      ko: "발왕산 천년주목숲길",
      en: "Balwangsan Yew Forest Trail",
      ja: "バルワンサン イチイの森の道",
    },
    type: StreamType.HLS,
    url: "https://live.yongpyong.co.kr/cam02/index.m3u8",
  },
  {
    name: {
      ko: "모나용평 진입로",
      en: "Mona Yongpyong Entrance",
      ja: "モナ ヨンピョン 入口",
    },
    type: StreamType.HLS,
    url: "https://live.yongpyong.co.kr/cam05/index.m3u8",
  },
];
