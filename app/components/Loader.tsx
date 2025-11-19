import React from 'react';
import styled from 'styled-components';

interface LoaderProps {
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
}

const Loader: React.FC<LoaderProps> = ({ size = 'md', onClick, className }) => {
  return (
    <StyledWrapper size={size} onClick={onClick} className={className}>
      <div className="loader">
        <div className="modelViewPort">
          <div className="eva">
            <div className="head">
              <div className="eyeChamber">
                <div className="eye" />
                <div className="eye" />
              </div>
            </div>
            <div className="body">
              <div className="hand" />
              <div className="hand" />
              <div className="scannerThing" />
              <div className="scannerOrigin" />
            </div>
          </div>
        </div>
      </div>
    </StyledWrapper>
  );
}

const StyledWrapper = styled.div<{ size: 'sm' | 'md' | 'lg' }>`
  cursor: ${props => props.onClick ? 'pointer' : 'default'};
  transition: all 0.2s ease-in-out;
  
  &:hover {
    transform: ${props => props.onClick ? 'scale(1.05)' : 'none'};
  }

  .modelViewPort {
    /* The black circle background around the model*/
    perspective: 1000px;
    width: ${props => {
      switch (props.size) {
        case 'sm': return '2.5rem';
        case 'lg': return '20rem';
        default: return '10rem';
      }
    }};
    aspect-ratio: 1;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    background: transparent; /* Changed from #000 to transparent */
    overflow: hidden;
  }
  .eva {
    --EVA-ROTATION-DURATION: 4s;
    transform-style: preserve-3d;
    animation: rotateRight var(--EVA-ROTATION-DURATION) linear infinite alternate;
  }
  .head {
    position: relative;
    width: ${props => {
      switch (props.size) {
        case 'sm': return '0.75rem';
        case 'lg': return '6rem';
        default: return '3rem';
      }
    }};
    height: ${props => {
      switch (props.size) {
        case 'sm': return '0.5rem';
        case 'lg': return '4rem';
        default: return '2rem';
      }
    }};
    border-radius: 48% 53% 45% 55% / 79% 79% 20% 22%;
    background: linear-gradient(to right, white 45%, gray);
  }
  .eyeChamber {
    width: ${props => {
      switch (props.size) {
        case 'sm': return '0.56rem';
        case 'lg': return '4.5rem';
        default: return '2.25rem';
      }
    }};
    height: ${props => {
      switch (props.size) {
        case 'sm': return '0.34rem';
        case 'lg': return '2.75rem';
        default: return '1.38rem';
      }
    }};
    position: relative;
    left: 50%;
    top: 55%;
    border-radius: 45% 53% 45% 48% / 62% 59% 35% 34%;
    background-color: #0c203c;
    box-shadow: 0px 0px 2px 2px white, inset 0px 0px 0px 2px black;
    transform: translate(-50%, -50%);
    animation: moveRight var(--EVA-ROTATION-DURATION) linear infinite alternate;
  }
  .eye {
    width: ${props => {
      switch (props.size) {
        case 'sm': return '0.15rem';
        case 'lg': return '1.2rem';
        default: return '0.6rem';
      }
    }};
    height: ${props => {
      switch (props.size) {
        case 'sm': return '0.19rem';
        case 'lg': return '1.5rem';
        default: return '0.75rem';
      }
    }};
    position: absolute;
    border-radius: 50%;
  }
  .eye:first-child {
    left: ${props => {
      switch (props.size) {
        case 'sm': return '1.5px';
        case 'lg': return '12px';
        default: return '6px';
      }
    }};
    top: 50%;
    background: repeating-linear-gradient(
      65deg,
      #9bdaeb 0px,
      #9bdaeb 1px,
      white 2px
    );
    box-shadow: inset 0px 0px 5px #04b8d5, 0px 0px 15px 1px #0bdaeb;
    transform: translate(0, -50%) rotate(-65deg);
  }
  .eye:nth-child(2) {
    right: ${props => {
      switch (props.size) {
        case 'sm': return '1.5px';
        case 'lg': return '12px';
        default: return '6px';
      }
    }};
    top: 50%;
    background: repeating-linear-gradient(
      -65deg,
      #9bdaeb 0px,
      #9bdaeb 1px,
      white 2px
    );
    box-shadow: inset 0px 0px 5px #04b8d5, 0px 0px 15px 1px #0bdaeb;
    transform: translate(0, -50%) rotate(65deg);
  }
  .body {
    width: ${props => {
      switch (props.size) {
        case 'sm': return '0.75rem';
        case 'lg': return '6rem';
        default: return '3rem';
      }
    }};
    height: ${props => {
      switch (props.size) {
        case 'sm': return '1rem';
        case 'lg': return '8rem';
        default: return '4rem';
      }
    }};
    position: relative;
    margin-block-start: ${props => {
      switch (props.size) {
        case 'sm': return '0.03rem';
        case 'lg': return '0.25rem';
        default: return '0.125rem';
      }
    }};
    border-radius: 47% 53% 45% 55% / 12% 9% 90% 88%;
    background: linear-gradient(to right, white 35%, gray);
  }
  .hand {
    position: absolute;
    left: ${props => {
      switch (props.size) {
        case 'sm': return '-0.19rem';
        case 'lg': return '-1.5rem';
        default: return '-0.75rem';
      }
    }};
    top: ${props => {
      switch (props.size) {
        case 'sm': return '0.09rem';
        case 'lg': return '0.75rem';
        default: return '0.38rem';
      }
    }};
    width: ${props => {
      switch (props.size) {
        case 'sm': return '0.25rem';
        case 'lg': return '2rem';
        default: return '1rem';
      }
    }};
    height: ${props => {
      switch (props.size) {
        case 'sm': return '0.69rem';
        case 'lg': return '5.5rem';
        default: return '2.75rem';
      }
    }};
    border-radius: 40%;
    background: linear-gradient(to left, white 15%, gray);
    box-shadow: 5px 0px 5px rgba(0, 0, 0, 0.25);
    transform: rotateY(55deg) rotateZ(10deg);
  }
  .hand:first-child {
    animation: compensateRotation var(--EVA-ROTATION-DURATION) linear infinite
      alternate;
  }
  .hand:nth-child(2) {
    left: 92%;
    background: linear-gradient(to right, white 15%, gray);
    transform: rotateY(55deg) rotateZ(-10deg);
    animation: compensateRotationRight var(--EVA-ROTATION-DURATION) linear
      infinite alternate;
  }
  .scannerThing {
    width: 0;
    height: 0;
    position: absolute;
    left: 60%;
    top: 10%;
    border-top: ${props => {
      switch (props.size) {
        case 'sm': return '22.5px solid #9bdaeb';
        case 'lg': return '180px solid #9bdaeb';
        default: return '90px solid #9bdaeb';
      }
    }};
    border-left: ${props => {
      switch (props.size) {
        case 'sm': return '31.25px solid transparent';
        case 'lg': return '250px solid transparent';
        default: return '125px solid transparent';
      }
    }};
    border-right: ${props => {
      switch (props.size) {
        case 'sm': return '31.25px solid transparent';
        case 'lg': return '250px solid transparent';
        default: return '125px solid transparent';
      }
    }};
    transform-origin: top left;
    mask: linear-gradient(to right, white, transparent 35%);
    animation: glow 2s cubic-bezier(0.86, 0, 0.07, 1) infinite;
  }
  .scannerOrigin {
    position: absolute;
    width: ${props => {
      switch (props.size) {
        case 'sm': return '1px';
        case 'lg': return '8px';
        default: return '4px';
      }
    }};
    aspect-ratio: 1;
    border-radius: 50%;
    left: 60%;
    top: 10%;
    background: #9bdaeb;
    box-shadow: inset 0px 0px 5px rgba(0, 0, 0, 0.5);
    animation: moveRight var(--EVA-ROTATION-DURATION) linear infinite;
  }
  @keyframes rotateRight {
    from {
      transform: rotateY(0deg);
    }
    to {
      transform: rotateY(25deg);
    }
  }
  @keyframes moveRight {
    from {
      transform: translate(-50%, -50%);
    }
    to {
      transform: translate(-40%, -50%);
    }
  }
  @keyframes compensateRotation {
    from {
      transform: rotateY(55deg) rotateZ(10deg);
    }
    to {
      transform: rotatey(30deg) rotateZ(10deg);
    }
  }
  @keyframes compensateRotationRight {
    from {
      transform: rotateY(55deg) rotateZ(-10deg);
    }
    to {
      transform: rotateY(70deg) rotateZ(-10deg);
    }
  }
  @keyframes glow {
    from {
      opacity: 0;
    }
    20% {
      opacity: 1;
    }
    45% {
      transform: rotate(-25deg);
    }
    75% {
      transform: rotate(5deg);
    }
    100% {
      opacity: 0;
    }
  }`;

export default Loader;