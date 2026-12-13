use slint::{Image, Rgba8Pixel, SharedPixelBuffer};

use crate::Indicator;

const SIZE: u32 = 32;
const SAMPLES_PER_AXIS: u32 = 4;
const RING_OUTER_RADIUS: f32 = 15.0;
const RING_INNER_RADIUS: f32 = 11.5;

const GRAY: [u8; 3] = [140, 140, 150];
const RED: [u8; 3] = [229, 72, 77];
const ORANGE: [u8; 3] = [232, 140, 60];
const YELLOW: [u8; 3] = [226, 178, 30];

// Each state has its own shape, so telling them apart doesn't depend on color.
pub fn draw_status_icon(indicator: Indicator) -> Image {
    let (color, has_mark): ([u8; 3], fn(f32, f32) -> bool) = match indicator {
        Indicator::Offline => (GRAY, |_, _| false),
        Indicator::Waiting => (GRAY, |x, y| x.hypot(y) <= 3.5),
        Indicator::Recording => (RED, |x, y| x.hypot(y) <= 8.0),
        Indicator::Paused => (ORANGE, |x, y| {
            (2.0..=5.0).contains(&x.abs()) && y.abs() <= 6.0
        }),
        Indicator::Problem => (YELLOW, |x, y| {
            x.abs() <= 1.75 && ((-7.0..=1.5).contains(&y) || (4.0..=7.5).contains(&y))
        }),
    };
    let covers = |x: f32, y: f32| {
        (RING_INNER_RADIUS..=RING_OUTER_RADIUS).contains(&x.hypot(y)) || has_mark(x, y)
    };

    let mut buffer = SharedPixelBuffer::<Rgba8Pixel>::new(SIZE, SIZE);
    for (index, pixel) in (0..).zip(buffer.make_mut_slice()) {
        let alpha = measure_coverage(index % SIZE, index / SIZE, covers);
        let [red, green, blue] = color;
        *pixel = Rgba8Pixel::new(red, green, blue, alpha);
    }
    Image::from_rgba8(buffer)
}

fn measure_coverage(column: u32, row: u32, covers: impl Fn(f32, f32) -> bool) -> u8 {
    let to_position = |cell: u32, sample: u32| {
        let offset = (sample as f32 + 0.5) / SAMPLES_PER_AXIS as f32;
        cell as f32 + offset - SIZE as f32 / 2.0
    };
    let covered = (0..SAMPLES_PER_AXIS * SAMPLES_PER_AXIS)
        .filter(|sample| {
            let x = to_position(column, sample % SAMPLES_PER_AXIS);
            let y = to_position(row, sample / SAMPLES_PER_AXIS);
            covers(x, y)
        })
        .count() as u32;
    (covered * 255 / (SAMPLES_PER_AXIS * SAMPLES_PER_AXIS)) as u8
}
