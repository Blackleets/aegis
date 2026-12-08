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
    epoch: Date;
    ndot: number;
    nddot: number;
    operationmode: number;
    gsto: number;
    error: number;
    isInitialized: () => boolean;
    propagate: (_msec: number) => EciVector | false;
    getPosition: (_msec: number) => EciVector | false;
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

  /** OMM (Orbit Mean-Elements Message) JSON format v3 - flattened shape used by CelesTrak GP data */
  export interface OMMJsonObjectV3 {
    /** NORAD catalog number (e.g., 25544) */
    NORAD_CAT_ID: number | string;
    /** International designator (COSPAR ID, e.g., "1998-067A") */
    OBJECT_ID: string;
    /** Satellite common name (e.g., "ISS (ZARYA)") */
    OBJECT_NAME: string;
    /** Epoch in ISO 8601 format (e.g., "2024-01-15T12:00:00.000Z") */
    EPOCH: string;
    /** Mean motion in revolutions per day */
    MEAN_MOTION: number;
    /** Eccentricity */
    ECCENTRICITY: number;
    /** Inclination in degrees */
    INCLINATION: number;
    /** Right ascension of ascending node in degrees */
    RA_OF_ASC_NODE: number;
    /** Argument of perigee in degrees */
    ARG_OF_PERICENTER: number;
    /** Mean anomaly in degrees */
    MEAN_ANOMALY: number;
    /** BSTAR drag term */
    BSTAR: number;
    /** Center body name (e.g., "EARTH") */
    CENTER_NAME: string;
    /** Reference frame (e.g., "TEME") */
    REF_FRAME: string;
    /** Time system (e.g., "UTC") */
    TIME_SYSTEM: string;
    /** Full nested OMM structure (optional, for complete spec compliance) */
    OMM?: {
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

  export function twoline2satrec(_line1: string, _line2: string): Satrec;
  export function propagate(_satrec: Satrec, _date: Date): { position: EciVector | false; velocity: EciVector | false };
  export function gstime(_date: Date): number;
  export function ecfToGeodetic(_pos: EciVector): GeodeticCoords;
  export function eciToEcf(_pos: EciVector, _gmst: number): EciVector;
  export function json2satrec(_json: OMMJsonObjectV3): Satrec;
  export function dopplerFactor(_obsGd: GeodeticCoords, _satEci: EciVector, _satVel: EciVector): number;
  export function findNextPass(
    _satrec: Satrec,
    _observer: GeodeticCoords,
    _startTime: Date,
    _maxPasses?: number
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
