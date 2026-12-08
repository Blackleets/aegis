// Type declarations for satellite.js v7.x
// Generated for AEGIS godseyeview module

declare module 'satellite.js' {
  export interface Satrec {
    satnum: number;
    epochdays: number;
    epochyr: number;
    classification: string;
    intldesg: string;
    ephtype: number;
    elnum: number;
    revnum: number;
    no_kozai: number;
    inclo: number;
    nodeo: number;
    ecco: number;
    argpo: number;
    mo: number;
    no_unkozai: number;
    a: number;
    bstar: number;
    rcse: number;
    inclo: number;
    nodeo: number;
    ecco: number;
    argpo: number;
    mo: number;
    no_kozai: number;
    a: number;
    bstar: number;
    epoch: Date;
    ndot: number;
    nddot: number;
    bstar: number;
    inclo: number;
    nodeo: number;
    ecco: number;
    argpo: number;
    mo: number;
    no_kozai: number;
    operationmode: number;
    satnum: number;
    epochdays: number;
    epochyr: number;
    classification: string;
    intldesg: string;
    ephtype: number;
    elnum: number;
    revnum: number;
    gsto: number;
    error: number;
    isInitialized: () => boolean;
    propagate: (msec: number) => EciVector | false;
    getPosition: (msec: number) => EciVector | false;
  }

  export interface EciVector {
    x: number;
    y: number;
    z: number;
  }

  export interface GeodeticCoords {
    longitude: number;
    latitude: number;
    height: number;
  }

  export interface OMMJsonObjectV3 {
    OMM: {
      HEADER: {
        COMMENT: string;
        ORIGINATOR: string;
        TLE_LINE0: string;
        TLE_LINE1: string;
        TLE_LINE2: string;
      };
      BODY: {
        OBJECT_ID: string;
        OBJECT_NAME: string;
        CENTER_NAME: string;
        REF_FRAME: string;
        TIME_SYSTEM: string;
        MEAN_ELEMENT: {
          EPOCH: string;
          MEAN_MOTION: number;
          ECCENTRICITY: number;
          INCLINATION: number;
          RA_OF_ASC_NODE: number;
          ARG_OF_PERICENTER: number;
          MEAN_ANOMALY: number;
        };
        DRAG: {
          BSTAR: number;
        };
      };
    };
  }

  export function twoline2satrec(line1: string, line2: string): Satrec;
  export function propagate(satrec: Satrec, date: Date): { position: EciVector | false; velocity: EciVector | false };
  export function gstime(date: Date): number;
  export function ecfToGeodetic(pos: EciVector): GeodeticCoords;
  export function eciToEcf(pos: EciVector, gmst: number): EciVector;
  export function json2satrec(json: OMMJsonObjectV3): Satrec;
  export function dopplerFactor(obsGd: GeodeticCoords, satEci: EciVector, satVel: EciVector): number;
  export function findNextPass(
    satrec: Satrec,
    observer: GeodeticCoords,
    startTime: Date,
    maxPasses?: number
  ): Array<{
    startTime: Date;
    endTime: Date;
    maxElevation: number;
  }>;

  export const constants: {
    tumin: number;
    mu: number;
    radiusearthkm: number;
    xke: number;
    j2: number;
    j3: number;
    j4: number;
    j3oj2: number;
  };
}
