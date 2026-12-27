use std::io::{self, Read, Write};

/// Largest frame accepted, in bytes. Game messages are tiny; this stops a hostile peer.
pub const MAX_FRAME: usize = 64 * 1024;

pub fn write_frame(out: &mut impl Write, data: &str) -> io::Result<()> {
    let bytes = data.as_bytes();
    if bytes.len() > MAX_FRAME {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "frame too large",
        ));
    }
    let len = u32::try_from(bytes.len())
        .map_err(|_| io::Error::new(io::ErrorKind::InvalidInput, "frame too large"))?;
    out.write_all(&len.to_be_bytes())?;
    out.write_all(bytes)?;
    out.flush()
}

/// Read one frame. `Ok(None)` means the peer closed the connection cleanly.
pub fn read_frame(input: &mut impl Read) -> io::Result<Option<String>> {
    let mut head = [0u8; 4];
    match input.read_exact(&mut head) {
        Ok(()) => {}
        Err(e) if e.kind() == io::ErrorKind::UnexpectedEof => return Ok(None),
        Err(e) => return Err(e),
    }
    let len = u32::from_be_bytes(head) as usize;
    if len > MAX_FRAME {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "frame too large",
        ));
    }
    let mut body = vec![0u8; len];
    input.read_exact(&mut body)?;
    String::from_utf8(body)
        .map(Some)
        .map_err(|_| io::Error::new(io::ErrorKind::InvalidData, "frame is not utf-8"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    #[test]
    fn round_trips_frames_in_order() {
        let mut buf = Vec::new();
        write_frame(&mut buf, "{\"a\":1}").expect("write");
        write_frame(&mut buf, "second").expect("write");
        let mut cur = Cursor::new(buf);
        assert_eq!(
            read_frame(&mut cur).expect("read").as_deref(),
            Some("{\"a\":1}")
        );
        assert_eq!(
            read_frame(&mut cur).expect("read").as_deref(),
            Some("second")
        );
        assert_eq!(read_frame(&mut cur).expect("read"), None);
    }

    #[test]
    fn rejects_oversized_frames_both_ways() {
        let big = "x".repeat(MAX_FRAME + 1);
        assert!(write_frame(&mut Vec::new(), &big).is_err());
        let mut forged = (u32::try_from(MAX_FRAME + 1).expect("fits"))
            .to_be_bytes()
            .to_vec();
        forged.extend_from_slice(b"junk");
        assert!(read_frame(&mut Cursor::new(forged)).is_err());
    }

    #[test]
    fn rejects_invalid_utf8() {
        let mut data = 2u32.to_be_bytes().to_vec();
        data.extend_from_slice(&[0xff, 0xfe]);
        assert!(read_frame(&mut Cursor::new(data)).is_err());
    }
}
