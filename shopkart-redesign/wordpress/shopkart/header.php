<?php
/**
 * Site header, search, cart drawer and menu.
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$sk_cats    = sk_categories();
$sk_brands  = sk_brands();
$sk_gw      = sk_enabled_gateways();
$sk_cart_n  = ( function_exists( 'WC' ) && WC()->cart ) ? WC()->cart->get_cart_contents_count() : 0;
$sk_shop    = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'shop' ) : home_url( '/' );
$sk_account = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'myaccount' ) : home_url( '/' );
$sk_wish    = sk_page_link( 'wishlist' );
$sk_primary = array();
foreach ( $sk_cats as $c ) {
	if ( $c->count > 0 ) {
		$sk_primary[] = $c;
	}
}
$sk_primary = array_slice( $sk_primary, 0, 4 );
?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#F4F5F7">
<link rel="preload" href="<?php echo esc_url( get_theme_file_uri( 'assets/fonts/Bricolage-latin.woff2' ) ); ?>" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="<?php echo esc_url( get_theme_file_uri( 'assets/fonts/Inter-latin.woff2' ) ); ?>" as="font" type="font/woff2" crossorigin>
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip" href="#main"><?php esc_html_e( 'Skip to content', 'shopkart' ); ?></a>

<aside class="topbar" aria-label="<?php esc_attr_e( 'Store highlights', 'shopkart' ); ?>"><div class="wrap topbar-in">
	<?php if ( isset( $sk_gw['cod'] ) ) : ?><span><?php echo sk_icon( 'cash' ); // phpcs:ignore ?><?php esc_html_e( 'Cash on delivery available', 'shopkart' ); ?></span><?php endif; ?>
	<?php
	$online = $sk_gw;
	unset( $online['cod'] );
	if ( $online ) :
		?>
		<span><?php echo sk_icon( 'card' ); // phpcs:ignore ?><?php echo esc_html( implode( ', ', array_slice( array_values( $online ), 0, 3 ) ) ); ?></span>
	<?php endif; ?>
	<span><?php echo sk_icon( 'bolt' ); // phpcs:ignore ?><?php echo esc_html( get_bloginfo( 'description' ) ? get_bloginfo( 'description' ) : __( 'Gadgets worth getting excited about', 'shopkart' ) ); ?></span>
</div></aside>

<div id="page">
<header class="hdr" id="hdr">
	<div class="wrap hdr-in">
		<button class="icon-btn menu-btn" type="button" data-open="menu" aria-label="<?php esc_attr_e( 'Open menu', 'shopkart' ); ?>" aria-haspopup="dialog"><?php echo sk_icon( 'menu' ); // phpcs:ignore ?></button>
		<a class="logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="shopkart home">
			<?php
			if ( has_custom_logo() ) {
				echo wp_kses_post( get_custom_logo() );
			} else {
				echo sk_logo_svg(); // phpcs:ignore
				echo '<span>shop<b>kart</b></span>';
			}
			?>
		</a>
		<nav class="nav" aria-label="<?php esc_attr_e( 'Main', 'shopkart' ); ?>">
			<button type="button" id="megaBtn" aria-expanded="false" aria-controls="mega"><?php esc_html_e( 'Shop', 'shopkart' ); ?> <?php echo sk_icon( 'chevron' ); // phpcs:ignore ?></button>
			<?php foreach ( array_slice( $sk_primary, 0, 3 ) as $c ) : ?>
				<a href="<?php echo esc_url( get_term_link( $c ) ); ?>"<?php echo ( is_tax( 'product_cat', $c->term_id ) ) ? ' aria-current="page"' : ''; ?>><?php echo esc_html( $c->name ); ?></a>
			<?php endforeach; ?>
			<?php if ( isset( $sk_primary[3] ) ) : ?><a class="hide-md" href="<?php echo esc_url( get_term_link( $sk_primary[3] ) ); ?>"><?php echo esc_html( $sk_primary[3]->name ); ?></a><?php endif; ?>
			<a class="hide-md" href="<?php echo esc_url( $sk_shop ); ?>"<?php echo ( function_exists( 'is_shop' ) && is_shop() ) ? ' aria-current="page"' : ''; ?>><?php esc_html_e( 'All products', 'shopkart' ); ?></a>
		</nav>
		<button class="hdr-search" type="button" data-open="search" aria-haspopup="dialog" aria-label="<?php esc_attr_e( 'Search gadgets', 'shopkart' ); ?>"><?php echo sk_icon( 'search' ); // phpcs:ignore ?><span><?php esc_html_e( 'Search gadgets', 'shopkart' ); ?></span><kbd>/</kbd></button>
		<div class="hdr-actions">
			<?php if ( $sk_wish ) : ?>
				<a class="icon-btn" href="<?php echo esc_url( $sk_wish ); ?>" aria-label="<?php esc_attr_e( 'Wishlist', 'shopkart' ); ?>"><?php echo sk_icon( 'heart' ); // phpcs:ignore ?><span class="count" data-count="wish" data-n="0" aria-hidden="true"></span></a>
			<?php endif; ?>
			<a class="icon-btn" href="<?php echo esc_url( $sk_account ); ?>" aria-label="<?php esc_attr_e( 'My account', 'shopkart' ); ?>"><?php echo sk_icon( 'user' ); // phpcs:ignore ?></a>
			<button class="icon-btn" type="button" data-open="cart" aria-label="<?php esc_attr_e( 'Open cart', 'shopkart' ); ?>" aria-haspopup="dialog"><?php echo sk_icon( 'bag' ); // phpcs:ignore ?><span class="count sk-cart-count" data-n="<?php echo (int) $sk_cart_n; ?>" aria-hidden="true"><?php echo $sk_cart_n ? (int) $sk_cart_n : ''; ?></span></button>
		</div>
	</div>
	<div class="mega" id="mega" hidden><div class="wrap mega-in">
		<div class="mega-cats">
			<?php
			foreach ( $sk_cats as $c ) :
				$rep = $c->count ? sk_rep_product( $c ) : null;
				?>
				<a href="<?php echo esc_url( get_term_link( $c ) ); ?>"<?php echo $c->count ? '' : ' class="soon"'; ?>>
					<span class="thumb"><?php echo $rep ? sk_img_tag( sk_primary_image( $rep ), '', 'pimg', true ) : sk_icon( 'box' ); // phpcs:ignore ?></span>
					<span><strong><?php echo esc_html( $c->name ); ?></strong><small><?php echo $c->count ? esc_html( sprintf( _n( '%d product', '%d products', $c->count, 'shopkart' ), $c->count ) ) : esc_html__( 'Coming soon', 'shopkart' ); ?></small></span>
				</a>
			<?php endforeach; ?>
		</div>
		<div class="mega-brands">
			<h3><?php esc_html_e( 'Shop by brand', 'shopkart' ); ?></h3>
			<?php foreach ( $sk_brands as $b ) : ?>
				<a href="<?php echo esc_url( get_term_link( $b ) ); ?>"><?php echo esc_html( sk_fix( $b->name ) ); ?><span><?php echo (int) $b->count; ?></span></a>
			<?php endforeach; ?>
			<a href="<?php echo esc_url( $sk_shop ); ?>"><?php esc_html_e( 'All products', 'shopkart' ); ?></a>
		</div>
	</div></div>
</header>

<main id="main">
